import { shuffle, type Rng } from "@learncoreskills/activity-kit";

import { byTier, pick, ri, type Ask, type Level } from "./common.js";

// Torn Calendar Page: the wind tore pages off the desert calendar; the child sticks the right day scraps back.
// Tier 1: one hole between two pages that are still there.
// Tier 2: one page is left and the hole is beside it: the day after it (hole on the right) or before it (left).
// Tier 3: one page is left and there is a hole on each side: both the day before and the day after.
// Only the neighbours are ever shown (never the whole week), so the missing name cannot be found by elimination.
// Days: 0 = Monday ... 6 = Sunday (the shared `day.N` words).

const WORDS = ["how", "then", "back", "hole", "page", "tray", "moved", "lang"];

const day = (d: number): number => ((d % 7) + 7) % 7;

export function tornPage(rng: Rng, l: Level): Ask {
  const tier = byTier(l.tier, 1, 2, 3);
  /** The days along the strip; `null` is a hole. */
  let pages: (number | null)[];
  let holes: number[];
  let scraps: number[];
  /** The slip each wrong scrap (tiers 1 and 2) shows. */
  const slip = new Map<number, string>();
  let prompt: string;
  let named: number;

  if (tier === 1) {
    // mid-week only: the hole is Tuesday to Saturday, so neither neighbour runs over the end of the week
    const hole = ri(rng, 1, 5);
    named = day(hole - 1);
    pages = [named, null, day(hole + 1)];
    holes = [hole];
    slip.set(day(hole - 2), "early").set(day(hole + 2), "late").set(day(hole + pick(rng, [3, 4])), "far");
    scraps = [hole, ...slip.keys()];
    prompt = "tpBetween";
  } else if (tier === 2) {
    named = ri(rng, 0, 6);
    const step = pick(rng, [1, -1]);
    const answer = day(named + step);
    pages = step === 1 ? [named, null] : [null, named];
    holes = [answer];
    const way = step === 1 ? "After" : "Before";
    slip.set(day(named - step), `way${way}`).set(day(named + 2 * step), `jump${way}`);
    const rest = [0, 1, 2, 3, 4, 5, 6].filter((d) => d !== named && d !== answer && !slip.has(d));
    slip.set(pick(rng, rest), "far");
    scraps = [answer, ...slip.keys()];
    prompt = step === 1 ? "tpAfter" : "tpBefore";
  } else {
    named = ri(rng, 0, 6);
    pages = [null, named, null];
    holes = [day(named - 1), day(named + 1)];
    scraps = [...holes, day(named - 2), day(named + 2)];
    prompt = "tpBoth";
  }

  const correct = holes.join(",");
  const misconception: Record<string, string> = {};
  let ids: string[];
  if (holes.length === 1) {
    ids = scraps.map(String);
    for (const [d, tag] of slip) misconception[String(d)] = tag;
  } else {
    ids = scraps.flatMap((a) => scraps.filter((b) => b !== a).map((b) => `${a},${b}`));
    const swapped = [...holes].reverse().join(",");
    for (const id of ids) {
      if (id !== correct) misconception[id] = id === swapped ? "swap" : "jump";
    }
  }
  const tile = (d: number): { id: string; name: string } => ({ id: String(d), name: `§day.${d}` });
  const label = (id: string): string => id.split(",").map((d) => `§day.${d}`).join(" + ");

  return {
    game: "tornpage",
    payload: {
      pages: pages.map((d) => (d === null ? { id: "", name: "" } : tile(d))),
      scraps: shuffle(rng, scraps).map(tile),
      words: Object.fromEntries(WORDS.map((k) => [k, `§tp.w.${k}`])),
    },
    correctId: correct,
    options: shuffle(rng, ids).map((id) => ({ id, label: label(id) })),
    prompt,
    vars: { $day: `day.${named}` },
    misconception,
    title: "tim.tornpage",
  };
}
