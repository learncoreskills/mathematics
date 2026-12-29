import { shuffle, type Rng } from "@learncoreskills/activity-kit";

import { byTier, pick, ri, type Ask, type Level } from "./common.js";

// Twin Rockets (doubles to 5 + 5, Zoomia K): the child lights the twin rocket to match the first one, then says how
// many lights the two rockets have together. Tier 1: up to 3 + 3, dice layout, both rockets stay in sight. Tier 2: up
// to 5 + 5, scattered lights, the doors close before the total. Tier 3: the first rocket shows only a number. Tiers 2
// and 3 use every double up to 5 + 5, mostly 3, 4 and 5. The twin's lights may be in any positions: only how many counts.

/** Lights a wing can hold: one more than the largest double, so the child can also load too many. */
export const TWIN_SPOTS = 6;
/** The total buttons run from 1 to this (5 + 5). */
export const TWIN_TOTAL = 10;

/** Dice-like layouts on a wing of 2 columns by 3 rows (cells 0..5, row by row). */
const DICE: Record<number, number[]> = { 1: [2], 2: [0, 5], 3: [0, 2, 5] };

/** Tiers 2 and 3 use every double up to 5 + 5, with 3, 4 and 5 twice as likely. */
const MIX = [1, 2, 3, 3, 4, 4, 5, 5];

export function twinSlip(n: number, copied: number, total: number): string {
  if (copied !== n) return "not-twin";
  if (total === n) return "one-rocket";
  return Math.abs(total - 2 * n) === 1 ? "one-off" : "miscount";
}

export function twinRockets(rng: Rng, { tier }: Level): Ask {
  const n = tier >= 2 ? pick(rng, MIX) : ri(rng, 1, 3);
  // Tier 3 has no lights to count on the first rocket: only its number.
  const lit = tier >= 3 ? [] : tier <= 1 ? DICE[n]! : shuffle(rng, Array.from({ length: TWIN_SPOTS }, (_, i) => i)).slice(0, n);
  const correctId = `${n}:${2 * n}`;
  const options: { id: string; label: string }[] = [];
  const misconception: Record<string, string> = {};
  for (let copied = 1; copied <= TWIN_SPOTS; copied++) {
    for (let total = 1; total <= TWIN_TOTAL; total++) {
      const id = `${copied}:${total}`;
      options.push({ id, label: `§tr.twin ${copied}, §tr.total ${total}` });
      if (id !== correctId) misconception[id] = twinSlip(n, copied, total);
    }
  }
  return {
    game: "twinrockets",
    payload: {
      count: n,
      lit: [...lit].sort((a, b) => a - b),
      spots: TWIN_SPOTS,
      totals: TWIN_TOTAL,
      cover: tier >= 2,
      numeral: tier >= 3,
      words: {
        first: "§tr.first",
        twin: "§tr.twin",
        spot: "§tr.spot",
        ready: tier >= 2 ? "§tr.close" : "§tr.ready",
        totals: "§tr.totals",
        total: "§tr.total",
        closed: "§tr.closed",
        load: "§tr.load",
        ask: "§tr.ask",
      },
    },
    correctId,
    options,
    prompt: byTier(tier, "twinSee", "twinHide", "twinNumber"),
    vars: {},
    misconception,
  };
}
