import { shuffle, type Rng } from "@learncoreskills/activity-kit";

import { ri, type Ask, type Level } from "./common.js";

// Near Double Bays (near doubles, Zoomia): cars carry sums such as 6 + 7. Bays are labelled with double facts (6 + 6).
// The child parks each car at a close double, tags it "one more" or "one less", and only then works out numbers.
// The bays are doubles in a row, so both doubles next to a sum are offered and both are right.
// Tier 1: give the car's total. Tier 2: bigger doubles; give the double's total, then the car's total.
// Tier 3: one number is hidden (9 + ? = 19); the child uses the double of a number to find it.

export type BayAsk = "total" | "steps" | "missing";

export type BayVerdict = "right" | "bay" | "tag" | "double" | "total" | "missing";

/** In the `missing` tier `b` is the hidden number. */
export interface BayCar {
  a: number;
  b: number;
}

/** What the child did with one car: the bay (the number that is doubled), the tag and the numbers worked out. */
export interface BayPark {
  bay?: number;
  more?: boolean;
  /** The double's total (`steps` only). */
  double?: number;
  /** The car's total, or the hidden number. */
  value?: number;
}

export const baySlips = (ask: BayAsk): BayVerdict[] => (ask === "steps" ? ["bay", "tag", "double", "total"] : ["bay", "tag", ask]);

export function judgeBays(cars: BayCar[], parks: BayPark[], ask: BayAsk): BayVerdict {
  if (cars.some((c, i) => parks[i]?.bay !== c.a && parks[i]?.bay !== c.b)) return "bay";
  if (cars.some((c, i) => parks[i]!.more !== 2 * parks[i]!.bay! < c.a + c.b)) return "tag";
  if (ask === "steps" && parks.some((p) => p.double !== 2 * p.bay!)) return "double";
  if (ask === "missing") return cars.some((c, i) => parks[i]!.value !== c.b) ? "missing" : "right";
  return cars.some((c, i) => parks[i]!.value !== c.a + c.b) ? "total" : "right";
}

/** `lo`..`hi` is where the row of bays may start. */
export const bayTiers = (tier: number): { lo: number; hi: number; bays: number; cars: number; ask: BayAsk } =>
  tier <= 1 ? { lo: 2, hi: 4, bays: 5, cars: 3, ask: "total" } : tier === 2 ? { lo: 3, hi: 5, bays: 5, cars: 3, ask: "steps" } : { lo: 4, hi: 5, bays: 6, cars: 4, ask: "missing" };

function rollCars(rng: Rng, bays: number[], count: number, ask: BayAsk): BayCar[] {
  for (;;) {
    const cars = shuffle(rng, bays.slice(0, -1))
      .slice(0, count)
      .map((s): BayCar => (ri(rng, 0, 1) === 0 ? { a: s, b: s + 1 } : { a: s + 1, b: s }));
    // A hidden number is sometimes the bigger one and sometimes the smaller one.
    if (ask !== "missing" || new Set(cars.map((c) => c.a < c.b)).size === 2) return cars;
  }
}

export function doubleBays(rng: Rng, l: Level): Ask {
  const cfg = bayTiers(l.tier);
  const start = ri(rng, cfg.lo, cfg.hi);
  const bays = Array.from({ length: cfg.bays }, (_, i) => start + i);
  const cars = rollCars(rng, bays, cfg.cars, cfg.ask);
  const slips = baySlips(cfg.ask);
  const words = ["car", "bay", "cars", "bays", "oneMore", "oneLess", "doubleValue", "total", "number", "pickCar", "pickBay", "pickStep", "pickDouble", "pickTotal", "pickMissing"];
  const { a, b } = cars[0]!;
  return {
    game: "doublebays",
    payload: { bays, cars, ask: cfg.ask, words: Object.fromEntries(words.map((w) => [w, `§doublebays.${w}`])) },
    correctId: "right",
    options: ["right", ...slips].map((id) => ({ id, label: `§doublebays.slip.${id}` })),
    prompt: cfg.ask === "total" ? "bayTotal" : cfg.ask === "steps" ? "baySteps" : "bayMissing",
    // The first car is the example in the instructions.
    vars: { a, b, s: a + b },
    title: "fl.doublebays",
    misconception: Object.fromEntries(slips.map((id) => [id, id])),
  };
}
