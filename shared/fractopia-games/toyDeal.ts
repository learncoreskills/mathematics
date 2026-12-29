import { randInt, shuffle, type Rng } from "@learncoreskills/activity-kit";

import type { Ask } from "./families.js";

// Toy Box Deal (K, half of a set): the child puts toys one at a time into two boxes so both get the same, then says
// what half of the set is. Tier 1: up to 6 toys, lined up on spots. Tier 2: up to 10, heaped, so each box has to be
// counted. Tier 3: up to 10 with the lids shut, so the child has to take turns and keep count.
// The answer is the toys in the star box, `+`, the toys in the heart box, `=`, the number said: `4+4=4`.

export type BoxLook = "spots" | "heap" | "shut";

/** Places a toy can lie in a heaped box; more than any set has toys. */
export const HEAP_PLACES = 12;
/** The number buttons: the same every time, so they give nothing away. */
export const SAY_MAX = 10;

export interface ToyDealPayload {
  total: number;
  toy: string;
  look: BoxLook;
  /** Per box, the order in which the heap places are filled. */
  places: [number[], number[]];
}

const TOYS = ["🧸", "🚗", "⚽", "🪀", "🚂"];

const TIERS: { totals: number[]; look: BoxLook }[] = [
  { totals: [2, 4, 6], look: "spots" },
  { totals: [4, 6, 8, 10], look: "heap" },
  { totals: [6, 8, 10], look: "shut" },
];

export const dealAnswer = (star: number, heart: number, said: number): string => `${star}+${heart}=${said}`;

export function toyDeal(rng: Rng, tier: number): Ask {
  const { totals, look } = TIERS[Math.min(3, Math.max(1, tier)) - 1]!;
  const total = totals[randInt(rng, 0, totals.length - 1)]!;
  const all = Array.from({ length: HEAP_PLACES }, (_, i) => i);
  const payload: ToyDealPayload = {
    total,
    toy: TOYS[randInt(rng, 0, TOYS.length - 1)]!,
    look,
    places: [shuffle(rng, all), shuffle(rng, all)],
  };
  const half = total / 2;
  const correct = dealAnswer(half, half, half);

  const options: string[] = [];
  const misconception: Record<string, string> = {};
  for (let star = 0; star <= total; star++) {
    for (let said = 1; said <= SAY_MAX; said++) {
      const id = dealAnswer(star, total - star, said);
      options.push(id);
      if (id === correct) continue;
      misconception[id] = star !== half ? "uneven" : said === total ? "all" : "count";
    }
  }

  return {
    game: "toy-deal",
    payload: { ...payload },
    correctId: correct,
    options: options.map((id) => ({ id, label: id })),
    prompt: look === "shut" ? "toyDealShut" : "toyDeal",
    vars: { total },
    misconception,
  };
}
