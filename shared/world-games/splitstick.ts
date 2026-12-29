import { type Rng } from "@learncoreskills/activity-kit";

import { ri, type Ask, type Level } from "./common.js";

// Pebble Split (parts of a number to 10, Counting Creek): a row of pebbles has a stick in it. The child moves the stick,
// records both parts, and finds different ways to split the same whole. Tier 1: whole 4-6, both parts in sight, 2 ways.
// Tier 2: whole 6-8, the beaver's part hides under a leaf, 3 ways. Tier 3: whole 8-10, hidden part, every way.

/** One recorded way. `otter` is null when the game reads the otter's part itself (tiers 2 and 3). */
export interface SplitLine {
  /** Pebbles left of the stick when the line was kept. */
  at: number;
  otter: number | null;
  beaver: number;
}

export type SplitVerdict = "right" | "empty" | "count" | "hidden" | "same" | "few" | "missing";

/** How many different ways there are to split `whole` into two parts of at least 1 (2 and 3 is the way 3 and 2). */
export const allWays = (whole: number): number => Math.floor(whole / 2);

export function judgeSplit(whole: number, want: number, hidden: boolean, lines: readonly SplitLine[]): SplitVerdict {
  if (lines.length === 0) return "empty";
  if (lines.some((l) => (l.otter !== null && l.otter !== l.at) || l.beaver !== whole - l.at)) return hidden ? "hidden" : "count";
  const ways = new Set(lines.map((l) => Math.min(l.at, whole - l.at)));
  if (ways.size < lines.length) return "same";
  if (ways.size < want) return want === allWays(whole) && hidden ? "missing" : "few";
  return "right";
}

/**
 * The two parts of the line just kept, when it repeats an earlier way; otherwise null. Only lines with right numbers
 * count, so that showing the pair never gives away a hidden part.
 */
export function repeatedPair(whole: number, lines: readonly SplitLine[]): [number, number] | null {
  const right = (l: SplitLine) => (l.otter === null || l.otter === l.at) && l.beaver === whole - l.at;
  const last = lines[lines.length - 1];
  if (!last || !right(last)) return null;
  const again = lines.slice(0, -1).some((l) => right(l) && (l.at === last.at || l.at === whole - last.at));
  return again ? [last.at, last.beaver] : null;
}

// Drawn from 0..999 and folded, so that neighbouring seeds (whose first draws are close) give different rounds.
const from = (rng: Rng, lo: number, hi: number): number => lo + (ri(rng, 0, 999) % (hi - lo + 1));

const VERDICTS: Record<number, SplitVerdict[]> = {
  1: ["right", "empty", "count", "same", "few"],
  2: ["right", "empty", "hidden", "same", "few"],
  3: ["right", "empty", "hidden", "same", "missing"],
};

const WORDS = [
  "rule",
  "twice",
  "otter",
  "beaver",
  "stick",
  "left",
  "right",
  "keep",
  "kept",
  "hiddenPile",
  "pile",
  "and",
] as const;

export function splitStick(rng: Rng, l: Level): Ask {
  const tier = Math.min(3, Math.max(1, l.tier));
  // The smallest whole of each tier is 4, 6 or 8; each tier spans three numbers.
  const low = 2 + tier * 2;
  const whole = from(rng, low, low + 2);
  const hidden = tier > 1;
  const want = tier === 1 ? 2 : tier === 2 ? 3 : allWays(whole);
  const verdicts = VERDICTS[tier]!;
  return {
    game: "splitstick",
    payload: {
      whole,
      want,
      hidden,
      /** Every way: the number of ways is for the child to find out, so no empty lines are drawn for them. */
      every: tier === 3,
      start: from(rng, 1, whole - 1),
      words: { ...Object.fromEntries(WORDS.map((w) => [w, `§splitstick.${w}`])), how: `§splitstick.how${String(tier)}` },
    },
    correctId: "right",
    options: verdicts.map((v) => ({ id: v, label: `§splitstick.v.${v}` })),
    prompt: `splitstick.t${String(tier)}`,
    vars: { n: whole, w: want },
    title: "ns.splitstick",
    misconception: Object.fromEntries(verdicts.flatMap((v) => (v === "right" ? [] : [[v, `split-${v}`]]))),
  };
}
