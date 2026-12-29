import { randInt, shuffle, type Rng } from "@learncoreskills/activity-kit";

import type { Ask } from "./families.js";
import { stoneName } from "./stoneNames.js";

// Signs on the Shore: a boardwalk of posts, one equal step apart, has lost some of its number signs. The child drags
// sign cards onto the empty posts. Two cards are extra. The last post is always empty, so a count that runs too far is
// never ruled out by a sign that is still up. Tier 1: 6 posts, 2 empty, halves or quarters, the step is told, pizzas
// show the amount under the signs that are left. Tier 2: quarters, 3 empty, two of them side by side, no pizzas. Tier 3:
// 7 posts, 4 empty with the first and the last among them, the step is not told: mostly quarters, sometimes halves
// counted from a quarter, so signs such as 3/4 and 1 1/4 are needed either way. All values are in quarters.

export interface TrackLabelsPayload {
  /** Each post's sign, in quarters; `null` for an empty post. */
  posts: (number | null)[];
  /** The loose sign cards, in quarters: the missing ones and two extra. */
  cards: number[];
  /** Tier 1: a picture of the amount under each sign that is left. */
  pics: boolean;
}

/** `5` quarters reads `1 1/4`. */
export const signName = (quarters: number): string => stoneName(quarters, "1/2");

/** Which posts are empty, by tier. */
export const GAPS: Record<1 | 2 | 3, number[][]> = {
  1: [[1, 5], [2, 5], [3, 5]],
  2: [[1, 2, 5], [1, 4, 5], [2, 3, 5], [2, 4, 5]],
  // The three signs left always include two side by side, so the step can be read off the track.
  3: [[0, 1, 2, 6], [0, 1, 3, 6], [0, 1, 4, 6], [0, 1, 5, 6], [0, 2, 3, 6], [0, 2, 5, 6], [0, 3, 4, 6], [0, 3, 5, 6], [0, 4, 5, 6]],
};

export type TrackSlip = "posted" | "outside" | "order";

/** Every way to put `k` of the cards on `k` posts, in order. */
function arrange(cards: number[], k: number): number[][] {
  return k === 0 ? [[]] : cards.flatMap((c) => arrange(cards.filter((x) => x !== c), k - 1).map((rest) => [c, ...rest]));
}

export function trackLabels(rng: Rng, tier: number): Ask {
  const level = Math.min(3, Math.max(1, tier)) as 1 | 2 | 3;
  const pickOne = <T>(items: readonly T[]): T => items[randInt(rng, 0, items.length - 1)]!;
  // In quarters: 1 counts in quarters, 2 counts in halves.
  const step = level === 1 ? randInt(rng, 1, 2) : level === 2 ? 1 : randInt(rng, 1, 4) === 1 ? 2 : 1;
  // Tier 3 starts at least one step above 0 (the sign before the first post is a card) and counts halves from a quarter.
  const start =
    level === 1
      ? step === 1
        ? randInt(rng, 0, 4)
        : 2 * randInt(rng, 0, 2)
      : level === 2
        ? randInt(rng, 0, 8)
        : step === 1
          ? randInt(rng, 1, 12)
          : 3 + 2 * randInt(rng, 0, 4);
  const length = level === 3 ? 7 : 6;
  const stops = Array.from({ length }, (_, i) => start + i * step);
  const gaps = pickOne(GAPS[level]);
  const right = gaps.map((i) => stops[i]!);

  // The extra cards are miscounts. One runs a step past the empty last post (for quarters: a hop of 1/2 instead of
  // 1/4). Tier 3: the other runs a step before the empty first post. Tiers 1 and 2: the other repeats a sign that is up
  // beside a gap.
  const over = stops[length - 1]! + step;
  const beside = stops.filter((_, i) => !gaps.includes(i) && (gaps.includes(i - 1) || gaps.includes(i + 1)));
  const other = level === 3 ? start - step : pickOne(beside);
  const cards = shuffle(rng, [...right, over, other]);

  const slipOf = (card: number): TrackSlip => {
    if (!stops.includes(card)) return "outside";
    return right.includes(card) ? "order" : "posted";
  };

  const correctId = right.join("-");
  const options: Ask["options"] = [];
  const misconception: Record<string, string> = {};
  for (const run of arrange(cards, right.length)) {
    const id = run.join("-");
    options.push({ id, label: run.map(signName).join(", ") });
    const bad = run.findIndex((v, i) => v !== right[i]);
    if (bad >= 0) misconception[id] = slipOf(run[bad]!);
  }

  const payload: TrackLabelsPayload = { posts: stops.map((v, i) => (gaps.includes(i) ? null : v)), cards, pics: level === 1 };
  const prompt = level === 3 ? "trackFind" : step === 1 ? "trackQuarter" : "trackHalf";
  return { game: "track-labels", payload: { ...payload }, correctId, options, prompt, vars: {}, misconception };
}
