import { byTier, pick, type Ask, type Level } from "./common.js";
import type { Rng } from "@learncoreskills/activity-kit";

// Coin Row Race (G1 count coins of one value, Mintopia): a runner races along a row of equal coins, and at each flag
// the child types how much money the runner has passed (skip-counting by 2, 5 or 10, totals up to 50).
// Tier 1: short rows, a flag after every coin. Tier 2: longer rows, a flag after every coin. Tier 3: only a few flags,
// so the child counts on over several coins before writing a number.
// Answer: the flag numbers joined with "_" (never a dot or a comma, which would read as one decimal number).

interface Race {
  value: number;
  count: number;
  /** How many coins lie behind the runner at each flag; the last flag is the finish. */
  flags: number[];
}

const every = (value: number, count: number): Race => ({ value, count, flags: Array.from({ length: count }, (_, i) => i + 1) });
const some = (value: number, flags: number[]): Race => ({ value, count: flags[flags.length - 1]!, flags });

const SHORT: Race[] = [every(5, 4), every(2, 6), every(10, 3), every(5, 3), every(2, 7), every(5, 5)];
const LONG: Race[] = [every(2, 9), every(5, 7), every(10, 5), every(2, 10), every(5, 8), every(5, 9)];
const FAR: Race[] = [
  some(5, [3, 6]),
  some(2, [3, 7, 11]),
  some(5, [3, 4, 9]),
  some(10, [2, 5]),
  some(2, [2, 7, 12]),
  some(5, [2, 6, 10]),
  some(10, [2, 4]),
];

export function coinRace(rng: Rng, l: Level): Ask {
  const { value, count, flags } = pick(rng, byTier(l.tier, SHORT, LONG, FAR));
  const right = flags.map((f) => f * value);
  const last = right[right.length - 1]!;
  const endingOn = (end: number): number[] => [...right.slice(0, -1), end];
  const slips: [tag: string, numbers: number[]][] = [
    ["count", flags],
    ["same", flags.map(() => value)],
    ["ones", flags.map((_, i) => right[0]! + i)],
    ["jump", flags.map((_, i) => value * (i + 1))],
    ["short", endingOn(last - value)],
    ["far", endingOn(last + value)],
  ];
  const correctId = right.join("_");
  const tags = new Map<string, string>();
  for (const [tag, numbers] of slips) {
    const id = numbers.join("_");
    if (id !== correctId && !tags.has(id)) tags.set(id, tag);
  }
  const words = ["track", "coinPiece", "flag", "empty", "start", "finish", "pad", "digit", "hop", "typed"];
  return {
    game: "coinrace",
    payload: { value, count, flags, words: Object.fromEntries(words.map((w) => [w, `§cr.${w}`])) },
    correctId,
    options: [correctId, ...tags.keys()].map((id) => ({ id, label: id.split("_").join(" · ") })),
    prompt: flags.length === count ? "coinRace" : "coinRaceFar",
    vars: {},
    title: "mon.coinRace",
    misconception: Object.fromEntries(tags),
  };
}
