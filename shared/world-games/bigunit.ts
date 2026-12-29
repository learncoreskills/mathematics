import { pick, byTier, type Ask, type Level } from "./common.js";
import type { Rng } from "@learncoreskills/activity-kit";

// Big Block, Small Block (bridge to the centimetre, Metrovia): the same harbour ribbon is measured with two kinds of block.
// The child first guesses which kind needs more blocks (or whether it is the same number), then lays both rows and counts
// them. A block 1 cm long gives the length in cm. Tier 1: two lengths of block, each lying under the start of the ribbon.
// Tier 2: longer ribbons, the blocks lie apart, and one stands taller (usually the shorter one, sometimes the longer one,
// so height tells nothing). Once in a while the two have the same length.

export const BIG_COLOURS = ["blue", "orange"] as const;
export type BigColour = (typeof BIG_COLOURS)[number];
export type BigGuess = BigColour | "same";
export interface BigUnit {
  colour: BigColour;
  /** Length of one block in cm. */
  cm: number;
  /** A tall block is higher, never longer. */
  tall: boolean;
}
export const BIG_FAULTS = ["short", "past", "count", "guess"] as const;
/** The longest row the board can show, in cm. */
export const BIG_ROOM = 13;

/** Block lengths (shorter first) with the ribbon lengths both of them fill exactly. */
type Pair = { cm: [number, number]; lens: number[] };
const EASY: Pair[] = [
  { cm: [1, 2], lens: [4, 6, 8] },
  { cm: [1, 3], lens: [6, 9] },
];
const HARD: Pair[] = [
  { cm: [1, 2], lens: [10, 12] },
  { cm: [1, 3], lens: [9, 12] },
  { cm: [2, 3], lens: [6, 12] },
];
/** The trap: same length, one block taller. */
const EQUAL: Pair[] = [
  { cm: [1, 1], lens: [7, 8, 9] },
  { cm: [2, 2], lens: [8, 10, 12] },
];

/** Which colour needs more blocks; "same" when both are equally long. */
export function bigTruth(units: readonly BigUnit[]): BigGuess {
  const [a, b] = units;
  if (!a || !b || a.cm === b.cm) return "same";
  return a.cm < b.cm ? a.colour : b.colour;
}

/** The two right counts when rows, counts and guess are all good, else the first slip. */
export function judgeBig(
  guess: BigGuess,
  laid: readonly number[],
  found: readonly number[],
  len: number,
  units: readonly BigUnit[],
): string {
  const need = units.map((u) => len / u.cm);
  if (need.some((n, i) => (laid[i] ?? 0) < n)) return "short";
  if (need.some((n, i) => (laid[i] ?? 0) > n)) return "past";
  if (need.some((n, i) => found[i] !== n)) return "count";
  if (guess !== bigTruth(units)) return "guess";
  return need.join("/");
}

export function bigUnit(rng: Rng, l: Level): Ask {
  const tier = byTier(l.tier, 1, 2, 2);
  const trap = tier === 2 && pick(rng, [true, false, false, false, false, false, false, false]);
  const pair = pick(rng, tier === 1 ? EASY : trap ? EQUAL : HARD);
  const len = pick(rng, pair.lens);
  const first = pick<BigColour>(rng, [...BIG_COLOURS]);
  const second: BigColour = first === "blue" ? "orange" : "blue";
  const [small, big] = pair.cm;
  // Tier 2 only: one block stands tall, two times in three the shorter one.
  const tallSmall = pick(rng, [true, true, false]);
  const units: BigUnit[] = [
    { colour: first, cm: small, tall: tier === 2 && tallSmall },
    { colour: second, cm: big, tall: tier === 2 && !tallSmall },
  ];
  if (pick(rng, [true, false])) units.reverse();
  const correct = units.map((u) => len / u.cm).join("/");

  const misconception: Record<string, string> = {};
  for (const id of BIG_FAULTS) misconception[id] = id;

  const words: Record<string, string> = {};
  for (const key of ["guess", "lay", "ribbon", "same"]) words[key] = `§bu.${key}`;
  for (const c of BIG_COLOURS) {
    for (const key of ["name", "row", "add", "take", "less", "more"]) words[`${key}_${c}`] = `§bu.${key}.${c}`;
  }
  // The centimetre sentence exists only for a block that really is 1 cm long.
  for (const u of units) if (u.cm === 1) words[`cm_${u.colour}`] = `§bu.cm.${u.colour}`;

  return {
    game: "bigunit",
    payload: { len, sample: tier === 1 ? "under" : "apart", units, words },
    correctId: correct,
    options: [{ id: correct, label: correct.replace("/", " · ") }, ...BIG_FAULTS.map((id) => ({ id, label: `§bu.out.${id}` }))],
    prompt: "bigunit.which",
    vars: {},
    title: "mea.bigunit",
    misconception,
  };
}
