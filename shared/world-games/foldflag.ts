import type { Rng } from "@learncoreskills/activity-kit";

import { byTier, pick, ri, type Ask, type Level } from "./common.js";

// Share the Stars (halves of even numbers to 20, Zoomia K): stars stand in columns on a race flag. The child moves a
// divider bar between columns until half of the stars are on each side, then says how many are on one side. The two
// sides never have the same number of columns, so the middle of the flag is no clue: the stars must be counted.
// Tier 1: 4 to 10 stars, the two sides are coloured. Tier 2: 10 to 14 stars, no colours. Tier 3: 14 to 20 stars in
// taller columns, and the stars hide once they are shared.

/** The number buttons run from 1 to this (half of 20). */
export const FOLD_NUMBERS = 10;

/** A run of column heights between `lo` and `hi` that holds `total` stars. */
function columns(rng: Rng, total: number, lo: number, hi: number): number[] {
  const out: number[] = [];
  let rest = total;
  while (rest > 0) {
    const fits = Array.from({ length: hi - lo + 1 }, (_, i) => lo + i).filter((x) => x === rest || rest - x >= lo);
    const next = pick(rng, fits);
    out.push(next);
    rest -= next;
  }
  return out;
}

export function foldSlip(half: number, leftColumns: number, said: number): string {
  if (said === 2 * half) return "all-stars";
  if (said === leftColumns) return "columns";
  return Math.abs(said - half) === 1 ? "one-off" : "miscount";
}

export function foldFlag(rng: Rng, { tier }: Level): Ask {
  const half = ri(rng, byTier(tier, 2, 5, 7), byTier(tier, 5, 7, 10));
  const lo = byTier(tier, 1, 1, 2);
  const hi = byTier(tier, 2, 3, 4);
  const left = columns(rng, half, lo, hi);
  let right = columns(rng, half, lo, hi);
  // Every half in every tier can be built with two different column counts, so this ends.
  while (right.length === left.length) right = columns(rng, half, lo, hi);
  const cols = [...left, ...right];
  const correctId = `${half}:${half}`;
  const options: { id: string; label: string }[] = [];
  const misconception: Record<string, string> = {};
  let stars = 0;
  for (const height of cols.slice(0, -1)) {
    stars += height;
    if (stars === half) continue;
    const id = `${stars}:0`;
    options.push({ id, label: `§ff.left ${stars}, §ff.uneven` });
    misconception[id] = stars > half ? "left-more" : "right-more";
  }
  for (let said = 1; said <= FOLD_NUMBERS; said++) {
    const id = `${half}:${said}`;
    options.push({ id, label: `§ff.left ${half}, §ff.each ${said}` });
    if (said !== half) misconception[id] = foldSlip(half, left.length, said);
  }
  return {
    game: "foldflag",
    payload: {
      cols,
      numbers: FOLD_NUMBERS,
      tint: tier <= 1,
      cover: tier >= 3,
      words: {
        flag: "§ff.flag",
        line: "§ff.line",
        left: "§ff.moveLeft",
        right: "§ff.moveRight",
        fold: "§ff.fold",
        move: "§ff.move",
        ask: "§ff.ask",
        numbers: "§ff.numbers",
        count: "§ff.count",
        hidden: "§ff.hidden",
        halfOf: "§ff.halfOf",
        is: "§ff.is",
      },
    },
    correctId,
    options,
    prompt: byTier(tier, "foldSee", "foldPlain", "foldHide"),
    vars: { n: 2 * half },
    misconception,
  };
}
