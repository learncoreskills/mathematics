import { shuffle, type Rng } from "@learncoreskills/activity-kit";

import { byTier, pick, ri, type Ask, type Level } from "./common.js";

// Fact Family Garage (subtract within 20 by thinking addition, Zoomia): a triangle card shows the whole and one part,
// the other part is hidden. The child opens every door that holds a true fact using all three numbers, so the hidden
// part has to be found by thinking addition. Tier 1: whole 7 to 12, four doors, the addition helper "k + ? = w" is
// shown. Tier 2: whole 11 to 17 (parts up to 9), six doors, no helper. Tier 3: whole 13 to 20, six doors, some facts
// written answer first, and doors with true facts that belong to another family.

/** A door's fact: add `k + h = w`, turned `h + k = w`, take `w − k = h`, away `w − h = k`, `shown` adds k and w. */
export type DoorForm = "add" | "turned" | "take" | "away" | "shown" | "other";

export interface GarageDoor {
  id: string;
  text: string;
  form: DoorForm;
  right: boolean;
}

const FAMILY: DoorForm[] = ["add", "turned", "take", "away"];
const MINUS: DoorForm[] = ["take", "away"];

/** The whole and the shown part of a tier; the parts differ, and from tier 2 neither is 10. */
function numbers(rng: Rng, tier: number): { w: number; k: number } {
  for (;;) {
    const w = byTier(tier, ri(rng, 7, 12), ri(rng, 11, 17), ri(rng, 13, 20));
    const k = byTier(tier, ri(rng, 2, w - 2), ri(rng, 2, 9), ri(rng, 3, w - 3));
    const h = w - k;
    if (h === k || h < 2) continue;
    if (tier >= 2 && (k === 10 || h === 10)) continue;
    if (tier === 2 && h > 9) continue;
    return { w, k };
  }
}

/** A fact written with `p` as the hidden number. */
function fact(form: DoorForm, k: number, p: number, w: number, answerFirst: boolean): string {
  const [left, result]: [string, number] =
    form === "add" ? [`${k} + ${p}`, w]
    : form === "turned" ? [`${p} + ${k}`, w]
    : form === "take" ? [`${w} − ${k}`, p]
    : form === "away" ? [`${w} − ${p}`, k]
    : [`${k} + ${w}`, p];
  return answerFirst ? `${result} = ${left}` : `${left} = ${result}`;
}

export function factGarage(rng: Rng, l: Level): Ask {
  const tier = l.tier;
  const { w, k } = numbers(rng, tier);
  const h = w - k;
  // The believable wrong hidden number: one off, never the shown part.
  const near = pick(rng, [h - 1, h + 1].filter((n) => n >= 1 && n !== k && n < w));
  const doorCount = byTier(tier, 4, 6, 6);
  // Sometimes most doors are right and sometimes most are wrong, so the number seen most often is no clue.
  const rightCount = byTier(tier, ri(rng, 1, 3), ri(rng, 2, 4), ri(rng, 2, 4));
  const first = pick(rng, MINUS);
  const rightForms = [first, ...shuffle(rng, FAMILY.filter((f) => f !== first)).slice(0, rightCount - 1)];
  // Written answer first on some doors at tier 3.
  const flip = (): boolean => tier >= 3 && ri(rng, 0, 1) === 1;

  const doors: Omit<GarageDoor, "id">[] = rightForms.map((form) => ({ form, right: true, text: fact(form, k, h, w, flip()) }));

  const wrong: Omit<GarageDoor, "id">[] = [];
  const bad = (form: DoorForm): Omit<GarageDoor, "id"> => ({ form, right: false, text: fact(form, k, form === "shown" ? h : near, w, flip()) });
  const firstBad = pick(rng, MINUS);
  wrong.push(bad(firstBad));
  if (tier >= 3) {
    // A true fact of the same whole that is not about the shown part.
    let m = k;
    while (m === k || m === h || m * 2 === w) m = ri(rng, 2, w - 2);
    const text = pick(rng, [`${m} + ${w - m} = ${w}`, `${w} − ${m} = ${w - m}`]);
    wrong.push({ form: "other", right: false, text });
  }
  const pool: DoorForm[] = [...FAMILY.filter((f) => f !== firstBad), ...(tier >= 2 ? (["shown"] as const) : [])];
  for (const form of shuffle(rng, pool)) {
    if (wrong.length >= doorCount - rightCount) break;
    wrong.push(bad(form));
  }
  doors.push(...wrong.slice(0, doorCount - rightCount));

  const placed: GarageDoor[] = shuffle(rng, doors).map((d, i) => ({ ...d, id: `d${i}` }));
  const correctId = placed.filter((d) => d.right).map((d) => d.id).join(",");

  const options: Ask["options"] = [];
  const misconception: Record<string, string> = {};
  for (let mask = 1; mask < 1 << placed.length; mask++) {
    const open = placed.filter((_, i) => (mask & (1 << i)) !== 0);
    const id = open.map((d) => d.id).join(",");
    options.push({ id, label: open.map((d) => d.text).join(" ; ") });
    if (id === correctId) continue;
    const slipped = (form: DoorForm): boolean => open.some((d) => d.form === form);
    misconception[id] = slipped("shown") ? "added-shown" : open.some((d) => !d.right && d.form !== "other") ? "false-fact" : slipped("other") ? "other-family" : "left-shut";
  }

  const hiddenLeft = ri(rng, 0, 1) === 0;
  return {
    game: "factgarage",
    payload: {
      whole: w,
      parts: hiddenLeft ? ["?", String(k)] : [String(k), "?"],
      helper: tier <= 1 ? `${k} + ? = ${w}` : "",
      doors: placed.map(({ id, text }) => ({ id, text })),
      words: { triangle: "§garage.triangle", doors: "§garage.doors" },
    },
    correctId,
    options,
    prompt: "factgarage",
    vars: { k, total: w },
    title: "fl.factgarage",
    misconception,
  };
}
