import { shuffle, type Rng } from "@learncoreskills/activity-kit";

import { byTier, pick, ri, type Ask, type Level } from "./common.js";

// Double Lanes (doubles to 5 + 5, Zoomia K): sum cars roll down the road. The child sends each car to the "double"
// lane or the "other" lane, then says the total of every car in the double lane. Tier 1: 3 cars, sums up to 3 + 3, dots
// and numbers together. Tier 2: 4 cars, one side of each sum is only dots and the other only a number, so the two sides
// must be compared as amounts. Tier 3: numbers only, doubles from 2 + 2 to 5 + 5, and one other car with the same total
// as a double (2 + 4 beside 3 + 3), so the total alone does not tell.

/** The total buttons run from 1 to this (5 + 5). */
export const LANES_TOTAL = 10;

export type LaneShow = "both" | "dots" | "num";
export interface LaneCard {
  a: number;
  b: number;
  left: LaneShow;
  right: LaneShow;
}

/** What is wrong with one card's entry (0 = the other lane), given its two numbers; undefined when it is right. */
export function laneSlip(a: number, b: number, given: number): string | undefined {
  if (a !== b) return given === 0 ? undefined : "not-same";
  if (given === 2 * a) return undefined;
  if (given === 0) return "missed";
  if (given === a) return "one-side";
  return Math.abs(given - 2 * a) === 1 ? "one-off" : "miscount";
}

function others(tier: number): [number, number][] {
  const max = byTier(tier, 4, 5, 5);
  const gap = byTier(tier, 2, 2, 1);
  const out: [number, number][] = [];
  for (let a = 1; a <= max; a++) for (let b = 1; b <= max; b++) if (a !== b && Math.abs(a - b) <= gap) out.push([a, b]);
  return out;
}

export function doubleLanes(rng: Rng, { tier }: Level): Ask {
  const size = byTier(tier, 3, 4, 4);
  const doubles = ri(rng, 1, size - 1);
  const pool = byTier(tier, [1, 2, 3], [1, 2, 3, 4, 5], [2, 3, 4, 5]);
  const ns = shuffle(rng, pool).slice(0, doubles);
  const sums: [number, number][] = ns.map((n) => [n, n]);
  if (tier >= 3) {
    // Same total as a double, but two different numbers: 1 + 3, 2 + 4 or 3 + 5.
    const fit = ns.filter((n) => n <= 4);
    const n = fit.length > 0 ? pick(rng, fit) : ri(rng, 2, 4);
    sums.push(rng() < 0.5 ? [n - 1, n + 1] : [n + 1, n - 1]);
  }
  const rest = shuffle(rng, others(tier));
  for (const [a, b] of rest) {
    if (sums.length >= size) break;
    if (!sums.some(([x, y]) => x === a && y === b)) sums.push([a, b]);
  }
  const cards: LaneCard[] = shuffle(rng, sums).map(([a, b]) => {
    if (tier <= 1) return { a, b, left: "both", right: "both" };
    if (tier >= 3) return { a, b, left: "num", right: "num" };
    const dotsFirst = rng() < 0.5;
    return { a, b, left: dotsFirst ? "dots" : "num", right: dotsFirst ? "num" : "dots" };
  });

  const right = cards.map((c) => (c.a === c.b ? 2 * c.a : 0));
  const correctId = right.join(",");
  const options: { id: string; label: string }[] = [];
  const misconception: Record<string, string> = {};
  const add = (values: number[], tag?: string): void => {
    const id = values.join(",");
    if (options.some((o) => o.id === id)) return;
    options.push({ id, label: `§dl.answer ${values.map((v) => (v === 0 ? "–" : String(v))).join(" | ")}` });
    if (tag !== undefined && id !== correctId) misconception[id] = tag;
  };
  add(right);
  // One car wrong.
  cards.forEach((c, i) => {
    for (let given = 0; given <= LANES_TOTAL; given++) {
      const tag = laneSlip(c.a, c.b, given);
      if (tag !== undefined) add(right.map((v, j) => (j === i ? given : v)), tag);
    }
  });
  // The same slip on every car.
  add(cards.map((c) => (c.a === c.b ? c.a : 0)), "one-side");
  add(cards.map(() => 0), "missed");
  add(cards.map((c) => c.a + c.b), "not-same");

  return {
    game: "doublelanes",
    payload: {
      cards,
      totals: LANES_TOTAL,
      words: {
        sort: "§dl.sort",
        ask: "§dl.ask",
        done: "§dl.done",
        double: "§dl.double",
        other: "§dl.other",
        car: "§dl.car",
        dots: "§dl.dots",
        total: "§dl.total",
        totals: "§dl.totals",
        road: "§dl.road",
      },
    },
    correctId,
    options,
    prompt: byTier(tier, "lanesSee", "lanesMix", "lanesNum"),
    vars: {},
    misconception,
  };
}
