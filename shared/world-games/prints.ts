import { shuffle, type Rng } from "@learncoreskills/activity-kit";

import { pick, ri,type Ask, type Level } from "./common.js";

// Footprint trail (number patterns, Balance Bay): six footprints carry a number pattern and some numbers are washed
// away. The child picks the rule badge and writes the missing numbers. Answer: `<badge>:<numbers>`, e.g. `add2:10,12`.
// Tier 1: add 2, 5 or 10, the last two prints are empty. Tier 2: add or take away 2, 3, 4, 5 or 10. Tier 3: add or
// take away 3, 4, 6 or 9, with three empty prints at the start or in the middle.

const PRINTS = 6;
/** The rules of each tier. Tier 1 lists its three twice, so that neighbouring seeds land on different rules. */
const RULES = [
  [2, 5, 10, 2, 5, 10],
  [2, -2, 3, -3, 4, -4, 5, -5, 10, -10],
  [3, 9, -4, -6, 4, 6, -3, -9],
];
/** Tier 3's empty prints: at the start, in the middle, or both. Two neighbours always keep their numbers. */
const GAPS = [
  [0, 1, 4],
  [2, 3, 5],
  [0, 3, 5],
];
const badgeId = (step: number): string => `${step > 0 ? "add" : "sub"}${Math.abs(step)}`;
const badgeName = (step: number): string => `§pd.${step > 0 ? "add" : "sub"} ${Math.abs(step)}`;

export function footprintTrail(rng: Rng, l: Level): Ask {
  // The first draw of seeds next to each other is nearly the same number: skip it, so their rules differ.
  rng();
  const step = pick(rng, RULES[Math.min(l.tier, 3) - 1]!);
  const size = Math.abs(step);
  const hidden = l.tier >= 3 ? pick(rng, GAPS) : [4, 5];
  // `low` is the smallest number on the trail: a falling trail starts high enough to stay at 0 or more.
  const low = l.tier <= 1 ? ri(rng, 1, size === 10 ? 40 : 20) : ri(rng, 1, 30);
  const start = step > 0 ? low : low + size * (PRINTS - 1);
  const terms = Array.from({ length: PRINTS }, (_, i) => start + step * i);

  const firstShown = terms.findIndex((_, i) => !hidden.includes(i));
  /** The empty prints filled by jumping `by` from the closest number that shows. */
  const walk = (by: number): number[] =>
    hidden.map((i) => {
      let from = i - 1;
      while (hidden.includes(from)) from--;
      if (from < 0) from = firstShown;
      return terms[from]! + by * (i - from);
    });
  const right = hidden.map((i) => terms[i]!);
  const other = step > 0 ? 1 : -1;
  const near = (size + (size === 2 || ri(rng, 0, 1) === 0 ? 1 : -1)) * other;

  const answerId = (badge: number, numbers: number[]): string => `${badgeId(badge)}:${numbers.join(",")}`;
  const correctId = answerId(step, right);
  const options = [{ id: correctId, label: `${badgeName(step)} → ${right.join(", ")}` }];
  const misconception: Record<string, string> = {};
  const slip = (badge: number, numbers: number[], tag: string): void => {
    const id = answerId(badge, numbers);
    if (options.some((o) => o.id === id) || numbers.some((n) => n < 0 || n > 100)) return;
    options.push({ id, label: `${badgeName(badge)} → ${numbers.join(", ")}` });
    misconception[id] = tag;
  };
  slip(-step, right, "way");
  slip(-step, walk(-step), "way");
  slip(near, right, "size");
  slip(near, walk(near), "size");
  slip(step, walk(other), "one");
  slip(step, hidden.map((i) => terms[i]! + (i < firstShown ? -step : step)), "skip");
  // The prints before the first number, counted forwards instead of backwards.
  if (firstShown > 0) slip(step, hidden.map((i) => (i < firstShown ? terms[firstShown]! + step * (firstShown - i) : terms[i]!)), "back");

  return {
    game: "prints",
    payload: {
      trail: terms.map((n, i) => (hidden.includes(i) ? "" : String(n))),
      badges: shuffle(rng, [step, -step, near, -near]).map((s) => ({ id: badgeId(s), name: badgeName(s) })),
      words: { trail: "§pd.trail", print: "§pd.print", empty: "§pd.empty", badges: "§pd.badges", pad: "§pd.pad" },
    },
    correctId,
    options,
    prompt: "prints",
    vars: {},
    title: "alg.prints",
    misconception,
  };
}
