import { shuffle, type Rng } from "@learncoreskills/activity-kit";

import type { CabinAxis, CabinBadge } from "../scenes/world/types.js";
import { byTier, opts, pick, ri, type Ask, type Level } from "./common.js";

// Carroll Cabin (Chartlands, sort by two properties in a Carroll table): each badge goes in the box that fits the
// word on the side and the word on top. A box is written row then column: `yn` = fits the side word, not the top one.
// Tier 1: colour and shape only. Tier 2: two of four properties, the others only distract, "not" may come first.
// Tier 3: a helper has already placed four badges, some wrongly; fix them and place the rest.

export type CabinTrait = "colour" | "shape" | "stripes" | "size";

export const CABIN_VALUES: Record<CabinTrait, readonly string[]> = {
  colour: ["red", "blue", "yellow"],
  shape: ["round", "square", "star"],
  stripes: ["striped", "plain"],
  size: ["big", "small"],
};

export const CABIN_CELLS = ["yy", "yn", "ny", "nn"] as const;

export type CabinVerdict = "right" | "side" | "top" | "both" | "left";

/** The box a badge belongs in. */
export const cabinCell = (b: CabinBadge, down: CabinAxis, across: CabinAxis): string =>
  `${b[down.trait] === down.value ? "y" : "n"}${b[across.trait] === across.value ? "y" : "n"}`;

export function judgeCabin(badges: CabinBadge[], down: CabinAxis, across: CabinAxis, placed: Record<string, string>): CabinVerdict {
  const wrong = badges.filter((b) => placed[b.id] !== cabinCell(b, down, across));
  if (wrong.length === 0) return "right";
  // Only the helper's mistakes remain, untouched.
  if (wrong.every((b) => b.start !== undefined && placed[b.id] === b.start)) return "left";
  const sameAt = (i: 0 | 1): boolean => wrong.every((b) => placed[b.id]?.[i] === cabinCell(b, down, across)[i]);
  if (sameAt(0)) return "top";
  return sameAt(1) ? "side" : "both";
}

/** The badge as it is named aloud, from the translated words. Size is named only when sizes differ. */
export function badgeName(words: Record<string, string>, b: CabinBadge, sized: boolean): string {
  return words["name"]!
    .replace("[size]", sized ? words[b.size]! : "")
    .replace("[stripes]", b.stripes === "striped" ? words["striped"]! : "")
    .replace("[colour]", words[b.colour]!)
    .replace("[shape]", words[b.shape]!)
    .replace(/\s+/g, " ")
    .trim();
}

type Look = Pick<CabinBadge, "colour" | "shape" | "stripes" | "size">;

const WORDS = ["name", "red", "blue", "yellow", "round", "square", "star", "striped", "big", "small", "put", "shelf", "back", "table"];

export function carrollCabin(rng: Rng, l: Level): Ask {
  const pairs: [CabinTrait, CabinTrait][] = byTier<[CabinTrait, CabinTrait][]>(
    l.tier,
    [["colour", "shape"]],
    [["colour", "shape"], ["colour", "stripes"], ["shape", "stripes"], ["colour", "size"], ["shape", "size"]],
    [["colour", "shape"], ["colour", "stripes"], ["shape", "stripes"], ["colour", "size"], ["shape", "size"], ["stripes", "size"]],
  );
  const [first, second] = shuffle(rng, pick(rng, pairs)) as [CabinTrait, CabinTrait];
  const axis = (trait: CabinTrait): CabinAxis => {
    // "big" and "striped" are the only sensible words for their pair: "not small" would be a riddle.
    const value = trait === "stripes" ? "striped" : trait === "size" ? "big" : pick(rng, CABIN_VALUES[trait]);
    return { trait, value, yesFirst: l.tier <= 1 || rng() < 0.5, yes: `§cc.v.${value}`, no: `§cc.not.${value}` };
  };
  const down = axis(first);
  const across = axis(second);

  const varies = (t: CabinTrait): boolean => l.tier >= 2 || t === "colour" || t === "shape";
  const make = (cell: string): Look => {
    const value = (t: CabinTrait): string => {
      for (const [i, a] of [down, across].entries()) {
        if (a.trait === t) return cell[i] === "y" ? a.value : pick(rng, CABIN_VALUES[t].filter((v) => v !== a.value));
      }
      return varies(t) ? pick(rng, CABIN_VALUES[t]) : t === "stripes" ? "plain" : "big";
    };
    return { colour: value("colour"), shape: value("shape"), stripes: value("stripes"), size: value("size") };
  };

  // Every box gets a badge. In tier 1 "fits both" is one look only, so the extra badge goes elsewhere.
  const extra = shuffle(rng, l.tier <= 1 ? CABIN_CELLS.slice(1) : [...CABIN_CELLS]).slice(0, byTier(l.tier, 1, 2, 3));
  const cells = shuffle(rng, [...CABIN_CELLS, ...extra]);
  const seen = new Set<string>();
  const badges: CabinBadge[] = [];
  for (const [i, cell] of cells.entries()) {
    let look = make(cell);
    for (let tries = 0; tries < 200 && seen.has(Object.values(look).join()); tries++) look = make(cell);
    seen.add(Object.values(look).join());
    badges.push({ id: `b${i}`, ...look });
  }

  if (l.tier >= 3) {
    const wrong = ri(rng, 1, 3);
    const flipFirst = ri(rng, 0, 1);
    shuffle(rng, badges.map((_, i) => i)).slice(0, 4).forEach((index, n) => {
      const b = badges[index]!;
      const cell = cabinCell(b, down, across).split("");
      // A helper's mistake is wrong for one word only.
      if (n < wrong) {
        const at = (n + flipFirst) % 2;
        cell[at] = cell[at] === "y" ? "n" : "y";
      }
      badges[index] = { ...b, start: cell.join("") };
    });
  }

  const slips: CabinVerdict[] = l.tier >= 3 ? ["side", "top", "both", "left"] : ["side", "top", "both"];
  const words = Object.fromEntries(WORDS.map((w) => [w, `§cc.w.${w}`]));
  return {
    game: "carrollcabin",
    payload: { down, across, badges, sized: l.tier >= 2, words },
    correctId: "right",
    options: opts(["right", ...slips]),
    prompt: l.tier >= 3 ? "ccFix" : "ccSort",
    vars: {},
    title: "carrollcabin",
    misconception: Object.fromEntries(slips.map((s) => [s, s])),
  };
}
