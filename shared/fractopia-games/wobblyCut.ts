import { randInt, shuffle, type Rng } from "@learncoreskills/activity-kit";

import type { Ask } from "./families.js";
import { cutAnswer, shareSizes } from "./lineCutter.js";

// Fix the Wobbly Cut (equal and unequal shares): the food is already cut, but ONE line is in the wrong place. The child
// finds it and moves it (only one line may move) until every share is equal.
// Tier 1: halves of a chocolate bar in squares; the only line is off the middle.
// Tier 2: quarters of the bar; one of three lines is a little off and must be found.
// Tier 3: thirds of a plain sandwich or pizza, no squares to count, and the wrong line is inside another share: one
// share is double and must be cut again with a line carried from somewhere else.
// The answer is the share sizes, biggest first: `4+4+4`.

export type WobblyFood = "bar" | "sandwich" | "pizza";

export interface WobblyCutPayload {
  food: WobblyFood;
  shares: number;
  /** Places along the food (squares of the bar, or equal steps of the sandwich or round the pizza). */
  length: number;
  /** Where the lines are now; line `p` follows `p` places. */
  cuts: number[];
}

/** The share sizes made by lines at these places. */
export function wobblySizes(food: WobblyFood, length: number, cuts: readonly number[]): number[] {
  return shareSizes(food === "pizza" ? "pizza" : "sandwich", Array<number>(length).fill(1), cuts);
}

/** Every place a line may stand: a bar or sandwich line cannot stand on an end. */
export function places(food: WobblyFood, length: number): number[] {
  return Array.from({ length: food === "pizza" ? length : length - 1 }, (_, i) => (food === "pizza" ? i : i + 1));
}

const one = <T>(rng: Rng, items: readonly T[]): T => items[randInt(rng, 0, items.length - 1)]!;

export function wobblyCut(rng: Rng, tier: number): Ask {
  const level = Math.min(3, Math.max(1, tier));
  const food: WobblyFood = level < 3 ? "bar" : one(rng, ["sandwich", "pizza"] as const);
  const shares = level === 1 ? 2 : level === 2 ? 4 : 3;
  const size = level === 1 ? randInt(rng, 4, 7) : level === 2 ? randInt(rng, 3, 5) : 8;
  const length = shares * size;
  // A pizza is turned, so its good lines are not always straight up or across.
  const turn = food === "pizza" ? randInt(rng, 0, length - 1) : 0;
  const good = Array.from({ length: food === "pizza" ? shares : shares - 1 }, (_, i) => ((food === "pizza" ? i : i + 1) * size + turn) % length);

  const bad = randInt(rng, 0, good.length - 1);
  const home = good[bad]!;
  let wrong: number;
  if (level < 3) {
    // The line slid a little but is still between the same neighbours.
    const off = randInt(rng, 1, size - 2);
    wrong = (home + (rng() < 0.5 ? -off : off) + length) % length;
  } else {
    // The line is inside a share that does not touch its right place.
    const starts = Array.from({ length: shares }, (_, i) => (i * size + turn) % length).filter((s) => s !== home && (s + size) % length !== home);
    wrong = (one(rng, starts) + randInt(rng, 3, 5)) % length;
  }
  const cuts = good.map((p, i) => (i === bad ? wrong : p)).sort((a, b) => a - b);

  const correct = cutAnswer(Array<number>(shares).fill(size));
  // Everything the child can send: the sizes after moving any one line anywhere free.
  const misconception: Record<string, string> = {};
  const moved = [cuts.indexOf(wrong), ...cuts.map((_, i) => i).filter((i) => cuts[i] !== wrong)];
  for (const j of moved) {
    for (const p of places(food, length)) {
      if (cuts.includes(p)) continue;
      const sizes = wobblySizes(food, length, cuts.map((c, i) => (i === j ? p : c)));
      const id = cutAnswer(sizes);
      // The wrong line comes first, so a result it can also give is never blamed on a good line.
      if (id === correct || misconception[id] !== undefined) continue;
      misconception[id] = cuts[j] !== wrong ? "line" : Math.max(...sizes) - Math.min(...sizes) <= 2 ? "near" : "uneven";
    }
  }
  const options = shuffle(rng, [correct, ...Object.keys(misconception)]);

  const payload: WobblyCutPayload = { food, shares, length, cuts };
  return {
    game: "wobbly-cut",
    payload: { ...payload },
    correctId: correct,
    options: options.map((id) => ({ id, label: id })),
    prompt: shares === 2 ? "mendHalf" : food === "bar" ? "mendBar" : food === "pizza" ? "mendPizza" : "mendSandwich",
    vars: { n: shares },
    misconception,
  };
}
