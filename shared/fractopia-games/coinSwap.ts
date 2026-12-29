import { randInt, shuffle, type Rng } from "@learncoreskills/activity-kit";

import type { Ask } from "./families.js";

/** A coin shaped as a slice of the round coin: a half or a quarter. */
export type Coin = "h" | "q";
/** How the coins that come out of the machine must look. */
export type SwapRule = "halves" | "quarters" | "fewest" | "count";

export interface CoinSwapPayload {
  rule: SwapRule;
  /** The coins the child puts in. */
  purse: Coin[];
  /** Rule `count`: how many coins must come out. 0 for the other rules. */
  count: number;
  /** Tiers 1 and 2: coins are drawn as slices. Tier 3: every coin is round, only the number tells its value. */
  shaped: boolean;
}

/** The most coins of each kind the machine can give; above every answer, so a full tray gives nothing away. */
export const HALF_MAX = 4;
export const QUARTER_MAX = 7;

interface Case {
  rule: SwapRule;
  /** Half and quarter coins put in. */
  h: number;
  q: number;
  count?: number;
}

export const SWAP_CASES: Record<1 | 2 | 3, Case[]> = {
  1: [
    { rule: "halves", h: 0, q: 2 },
    { rule: "quarters", h: 1, q: 0 },
    { rule: "halves", h: 0, q: 4 },
    { rule: "quarters", h: 2, q: 0 },
    { rule: "halves", h: 0, q: 6 },
    { rule: "quarters", h: 3, q: 0 },
  ],
  2: [
    { rule: "fewest", h: 0, q: 3 },
    { rule: "quarters", h: 1, q: 1 },
    { rule: "fewest", h: 0, q: 5 },
    { rule: "quarters", h: 2, q: 1 },
    { rule: "fewest", h: 1, q: 2 },
    { rule: "quarters", h: 1, q: 2 },
    { rule: "fewest", h: 1, q: 3 },
  ],
  3: [
    { rule: "count", h: 0, q: 4, count: 3 },
    { rule: "count", h: 2, q: 0, count: 3 },
    { rule: "count", h: 0, q: 6, count: 4 },
    { rule: "count", h: 2, q: 1, count: 4 },
    { rule: "count", h: 1, q: 3, count: 3 },
    { rule: "count", h: 3, q: 0, count: 5 },
    { rule: "count", h: 0, q: 5, count: 3 },
  ],
};

/** The one handful that has the same amount (in quarters) and follows the rule. */
function swapped(rule: SwapRule, value: number, count: number): { h: number; q: number } {
  if (rule === "quarters") return { h: 0, q: value };
  if (rule === "count") return { h: value - count, q: 2 * count - value };
  return { h: Math.floor(value / 2), q: value % 2 };
}

const RULE_TAG: Record<SwapRule, string> = { halves: "stillQuarters", quarters: "stillHalves", fewest: "notFewest", count: "count" };

/**
 * Coin Swap: the child chooses the coins the swap machine gives back, worth exactly what was put in. Tier 1 swaps all
 * quarters for halves or all halves for quarters. Tier 2 starts from mixed coins, with one quarter sometimes left over.
 * Tier 3 asks for an exact number of coins, so only some of them are swapped. Answer: `<halves>h<quarters>q`.
 */
export function coinSwap(rng: Rng, tier: number): Ask {
  const level = Math.min(3, Math.max(1, tier)) as 1 | 2 | 3;
  const cases = SWAP_CASES[level];
  const { rule, h, q, count = 0 } = cases[randInt(rng, 0, cases.length - 1)]!;
  const value = 2 * h + q;
  const right = swapped(rule, value, count);
  const correctId = `${right.h}h${right.q}q`;
  const purse = shuffle(rng, [...Array<Coin>(h).fill("h"), ...Array<Coin>(q).fill("q")]);

  const options: Ask["options"] = [];
  const misconception: Record<string, string> = {};
  for (let a = 0; a <= HALF_MAX; a++) {
    for (let b = 0; b <= QUARTER_MAX; b++) {
      if (a + b === 0) continue;
      const id = `${a}h${b}q`;
      options.push({ id, label: `${a} × 1/2 + ${b} × 1/4` });
      if (id === correctId) continue;
      const out = 2 * a + b;
      misconception[id] = out === value ? RULE_TAG[rule] : a + b === h + q ? "oneForOne" : out < value ? "less" : "more";
    }
  }

  const payload: CoinSwapPayload = { rule, purse, count, shaped: level < 3 };
  const prompt = `coinSwap${rule[0]!.toUpperCase()}${rule.slice(1)}`;
  const vars: Record<string, number> = rule === "count" ? { n: count } : {};
  return { game: "coin-swap", payload: { ...payload }, correctId, options, prompt, vars, misconception };
}
