import { randInt, shuffle, type Rng } from "@learncoreskills/activity-kit";

import type { Ask } from "./families.js";

// Fair or Left Over?: three baskets of toys roll in. The child sorts each one: two friends can share it into fair
// halves (and says how many each gets), or one toy is left over. Answer, one part per basket in order, `-`-joined:
// the number each friend gets, or `x` for one left over.

/** `pair`: a button moves the toys two by two into two lines. `tick`: jumbled toys to count. `number`: a closed basket. */
export type PairMode = "pair" | "tick" | "number";

export interface PairBasket {
  /** Toys in the basket. */
  n: number;
  toy: string;
  /** Mode `tick`: the cell of a 5-wide grid each toy lies in. */
  spots: number[];
}

export interface PairOffPayload {
  mode: PairMode;
  baskets: PairBasket[];
  /** The largest half the child can name; above every answer, so no choice gives anything away. */
  max: number;
}

export const PAIR_LEVELS: Record<1 | 2 | 3, { mode: PairMode; low: number; high: number; max: number }> = {
  1: { mode: "pair", low: 2, high: 10, max: 6 },
  2: { mode: "tick", low: 7, high: 15, max: 8 },
  3: { mode: "number", low: 9, high: 20, max: 11 },
};

const TOYS = ["🧸", "🚗", "🦆", "⚽", "🪁", "⛵", "🤖", "🪀"];

function slip(n: number, chosen: string): string {
  if (n % 2 === 1) return "leftOver";
  if (chosen === "x") return "allPaired";
  const k = Number(chosen);
  if (k === n) return "allOfThem";
  return k < n / 2 ? "tooFew" : "tooMany";
}

export function pairOff(rng: Rng, tier: number): Ask {
  const { mode, low, high, max } = PAIR_LEVELS[Math.min(3, Math.max(1, tier)) as 1 | 2 | 3];
  const all = Array.from({ length: high - low + 1 }, (_, i) => low + i);
  // Every round holds both kinds of basket: one or two fair ones, the rest with one left over.
  const fair = randInt(rng, 1, 2);
  const sizes = shuffle(rng, [
    ...shuffle(rng, all.filter((n) => n % 2 === 0)).slice(0, fair),
    ...shuffle(rng, all.filter((n) => n % 2 === 1)).slice(0, 3 - fair),
  ]);
  const toys = shuffle(rng, TOYS);
  const cells = Array.from({ length: 20 }, (_, i) => i);
  const baskets: PairBasket[] = sizes.map((n, i) => ({
    n,
    toy: toys[i]!,
    spots: mode === "tick" ? shuffle(rng, cells).slice(0, n).sort((a, b) => a - b) : [],
  }));

  const right = sizes.map((n) => (n % 2 === 0 ? String(n / 2) : "x"));
  const correctId = right.join("-");
  // The right answer and every way of getting one basket wrong; several slips at once get the hint ladder.
  const choices = ["x", ...Array.from({ length: max }, (_, i) => String(i + 1))];
  const misconception: Record<string, string> = {};
  sizes.forEach((n, i) => {
    for (const chosen of choices) {
      if (chosen === right[i]) continue;
      misconception[right.map((part, k) => (k === i ? chosen : part)).join("-")] = slip(n, chosen);
    }
  });
  const options = [correctId, ...Object.keys(misconception)].map((id) => ({ id, label: id }));

  const payload: PairOffPayload = { mode, baskets, max };
  return { game: "pair-off", payload: { ...payload }, correctId, options, prompt: "pairOff", vars: {}, misconception };
}
