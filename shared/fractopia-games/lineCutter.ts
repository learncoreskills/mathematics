import { randInt, type ActivityQuestion, type Rng } from "@learncoreskills/activity-kit";

import type { Ask } from "./families.js";

// Line Cutter (G1, equal and unequal shares): the child puts knife lines on a sandwich or a pizza until it is in the
// asked number of equal shares. Tier 1: a sandwich marked in squares, halves only. Tier 2: a plain sandwich (halves,
// thirds, quarters) or pizza (thirds, quarters) with no marks. Tier 3: a stepped sandwich, where shares of the same width are not
// equal and the squares must be counted. The answer is the share sizes, biggest first: `4+4+4`.

export type CutMode = "squares" | "plain" | "steps";
export type CutFood = "sandwich" | "pizza";

export interface LineCutterPayload {
  mode: CutMode;
  food: CutFood;
  shares: number;
  /** Size of each column of the sandwich (or each equal step round the pizza); a cut goes between two of them. */
  heights: number[];
}

/** The most lines that can be on the food at once. */
export const maxLines = (food: CutFood): number => (food === "pizza" ? 6 : 5);

/** The sizes of the shares made by lines at these positions (a sandwich line `p` follows `p` columns). */
export function shareSizes(food: CutFood, heights: readonly number[], lines: readonly number[]): number[] {
  const sum = (from: number, to: number): number => {
    let total = 0;
    for (let i = from; i < to; i++) total += heights[i % heights.length]!;
    return total;
  };
  const at = [...lines].sort((a, b) => a - b);
  if (food === "pizza") {
    // One line from the middle to the edge does not part the pizza.
    if (at.length < 2) return [sum(0, heights.length)];
    return at.map((p, i) => sum(p, i + 1 < at.length ? at[i + 1]! : at[0]! + heights.length));
  }
  const ends = [0, ...at, heights.length];
  return ends.slice(1).map((end, i) => sum(ends[i]!, end));
}

export const cutAnswer = (sizes: readonly number[]): string => [...sizes].sort((a, b) => b - a).join("+");

/** Every way to write `total` as at most `most` whole sizes, biggest first. */
function splits(total: number, most: number, biggest = total): number[][] {
  if (total === 0) return [[]];
  if (most === 0) return [];
  const out: number[][] = [];
  for (let s = Math.min(total, biggest); s >= 1; s--) for (const rest of splits(total - s, most - 1, s)) out.push([s, ...rest]);
  return out;
}

/** A stepped sandwich whose `shares` equal shares exist but are not all the same width. */
function steps(rng: Rng, shares: number): number[] {
  const size = shares === 2 ? randInt(rng, 5, 8) : shares === 3 ? randInt(rng, 4, 5) : randInt(rng, 3, 4);
  for (;;) {
    const heights: number[] = [];
    for (let s = 0; s < shares; s++) {
      for (let left = size; left > 0; ) {
        const h = randInt(rng, 1, Math.min(3, left));
        heights.push(h);
        left -= h;
      }
    }
    if (heights.length > 12) continue;
    // The same number of columns in every share must be a wrong cut.
    const width = heights.length / shares;
    const sameWidth = Number.isInteger(width) && Array.from({ length: shares }, (_, s) => heights.slice(s * width, (s + 1) * width).reduce((a, b) => a + b, 0)).every((v) => v === size);
    if (!sameWidth) return heights;
  }
}

/** The lengths of unmarked food, by number of shares; each divides exactly. */
const PLAIN_LENGTHS: Record<number, number[]> = { 2: [8, 10, 12], 3: [9, 12], 4: [8, 12] };

/** Unmarked food is the same question when food and shares match; marked food when its squares match too. */
export function noCutTwiceRunning(): (question: ActivityQuestion) => string {
  let last = "";
  let key = "";
  return (question) => {
    const { mode, food, shares, heights } = question["payload"] as LineCutterPayload;
    const next = `${food} ${shares} ${mode === "plain" ? "" : heights.join(",")}`;
    if (next !== last) {
      last = next;
      key = question.id;
    }
    return key;
  };
}

export function lineCutter(rng: Rng, tier: number): Ask {
  const level = Math.min(3, Math.max(1, tier));
  let mode: CutMode = "steps";
  let food: CutFood = "sandwich";
  let shares: number;
  let heights: number[];
  if (level === 1) {
    mode = "squares";
    shares = 2;
    heights = Array<number>(2 * randInt(rng, 2, 6)).fill(randInt(rng, 1, 2));
  } else if (level === 2) {
    mode = "plain";
    food = randInt(rng, 0, 1) === 0 ? "sandwich" : "pizza";
    // A pizza in halves is always the same single cut across, so only the sandwich is halved here.
    shares = randInt(rng, food === "pizza" ? 3 : 2, 4);
    const lengths = PLAIN_LENGTHS[shares]!;
    heights = Array<number>(lengths[randInt(rng, 0, lengths.length - 1)]!).fill(1);
  } else {
    shares = randInt(rng, 2, 4);
    heights = steps(rng, shares);
  }

  const total = heights.reduce((a, b) => a + b, 0);
  const correct = cutAnswer(Array<number>(shares).fill(total / shares));
  const options: string[] = [];
  const misconception: Record<string, string> = {};
  for (const sizes of splits(total, 6)) {
    const id = cutAnswer(sizes);
    options.push(id);
    if (id !== correct) misconception[id] = sizes.length < shares ? "fewer" : sizes.length > shares ? "more" : mode === "plain" ? "uneven" : "squares";
  }

  const payload: LineCutterPayload = { mode, food, shares, heights };
  return {
    game: "line-cutter",
    payload: { ...payload },
    correctId: correct,
    options: options.map((id) => ({ id, label: id })),
    prompt: mode === "steps" ? "lineSteps" : food === "pizza" ? "linePizza" : "lineSandwich",
    vars: { n: shares },
    misconception,
  };
}
