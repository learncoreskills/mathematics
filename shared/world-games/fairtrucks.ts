import { shuffle, type Rng } from "@learncoreskills/activity-kit";

import { byTier, pick, ri, type Ask, type Level } from "./common.js";

// Fair Trucks (halves of even numbers to 20, Zoomia K): the depot holds an even number of crates. Several pairs of
// loaded trucks wait; only one pair takes every crate AND gives both trucks the same load. One wrong pair is equal but
// leaves crates behind (or wants too many), another takes exactly all crates but unequally, so both things must be
// checked. The doors then close and the child says how many crates one truck holds: half of the depot.
// Tier 1: 4 to 10 crates, trucks loaded in the same rows. Tier 2: 8 to 14 crates, each truck stacked its own way.
// Tier 3: 12 to 20 crates, only numbers on the depot and the trucks, four pairs.

/** The number buttons run from 1 to this (half of 20). */
export const TRUCK_NUMBERS = 10;

type Pair = [number, number];

const key = ([a, b]: Pair): string => `${Math.min(a, b)}/${Math.max(a, b)}`;

export function truckSlip(half: number, said: number): string {
  if (said === 2 * half) return "all-crates";
  return Math.abs(said - half) === 1 ? "one-off" : "miscount";
}

export function fairTrucks(rng: Rng, { tier }: Level): Ask {
  const half = ri(rng, byTier(tier, 2, 4, 6), byTier(tier, 5, 7, 10));
  const total = 2 * half;
  const d = half > 2 ? ri(rng, 1, 2) : 1;
  const uneven: Pair = shuffle(rng, [half + d, half - d]) as Pair;
  const other = pick(rng, [half - 1, half + 1]);
  const pairs: Pair[] = [
    [half, half],
    [other, other],
    uneven,
  ];
  if (tier >= 3) {
    // A fourth pair: another equal pair with the wrong total, or two loads that are only nearly the same.
    const extra: Pair[] = [
      ...[half - 2, half - 1, half + 1, half + 2].map((x): Pair => [x, x]),
      [half, half - 1],
      [half + 1, half],
    ];
    pairs.push(pick(rng, extra.filter((p) => pairs.every((q) => key(p) !== key(q)))));
  }
  const shown = shuffle(rng, pairs);
  const widths = shown.map((): Pair => {
    if (tier <= 1) return [5, 5];
    const [first, second] = shuffle(rng, [2, 3, 4]) as [number, number, number];
    return [first, second];
  });
  const correctId = `${half}:${half}:${half}`;
  const options: { id: string; label: string }[] = [];
  const misconception: Record<string, string> = {};
  for (const [a, b] of shown) {
    if (a === half && b === half) continue;
    const id = `${a}:${b}:0`;
    options.push({ id, label: `§ft.loads ${a}, ${b}` });
    misconception[id] = a !== b ? "unfair" : a < half ? "left-behind" : "too-many";
  }
  for (let said = 1; said <= TRUCK_NUMBERS; said++) {
    const id = `${half}:${half}:${said}`;
    options.push({ id, label: `§ft.loads ${half}, ${half}, §ft.one ${said}` });
    if (said !== half) misconception[id] = truckSlip(half, said);
  }
  return {
    game: "fairtrucks",
    payload: {
      total,
      pairs: shown,
      widths,
      // The depot's rows never break at the half.
      depotWidth: total === 10 ? 4 : total === 20 ? 6 : 5,
      numerals: tier >= 3,
      numbers: TRUCK_NUMBERS,
      words: {
        depot: "§ft.depot",
        crates: "§ft.crates",
        pair: "§ft.pair",
        tap: "§ft.tap",
        closed: "§ft.closed",
        ask: "§ft.ask",
        numbers: "§ft.numbers",
        count: "§ft.count",
        halfOf: "§ft.halfOf",
        is: "§ft.is",
      },
    },
    correctId,
    options,
    prompt: byTier(tier, "trucksSee", "trucksMix", "trucksNum"),
    vars: { n: total },
    misconception,
  };
}
