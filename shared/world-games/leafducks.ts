import { shuffle, type Rng } from "@learncoreskills/activity-kit";

import { byTier, ri, type Ask, type Level } from "./common.js";

// Ducks Under the Leaf (counting on, Counting Creek): some ducks are hidden under a leaf that shows how many, so they
// cannot be counted one by one. The child has to start at that number and give each duck on the creek the next number;
// the last one is the total. The answer is the numbers in order, cut at the first wrong one.
// Tier 1: 3 to 6 hidden, 1 to 3 loose, number stones in counting order.
// Tier 2: 6 to 12 hidden, 2 to 4 loose, stones mixed up.
// Tier 3: 11 to 16 hidden (teen numbers, up to 20 in all), 4 or 5 loose, stones mixed up.

const range = (from: number, to: number): number[] => Array.from({ length: to - from + 1 }, (_, i) => from + i);

const WORDS = {
  leaf: "§duck.leaf",
  duck: "§duck.duck",
  stone: "§duck.stone",
  stones: "§duck.stones",
  creek: "§duck.creek",
};

export function leafDucks(rng: Rng, l: Level): Ask {
  const loose = ri(rng, byTier(l.tier, 1, 2, 4), byTier(l.tier, 3, 4, 5));
  const hidden = ri(rng, byTier(l.tier, 3, 6, 11), byTier(l.tier, 6, 12, 20 - loose));
  const path = range(hidden + 1, hidden + loose);
  // 1, 2, 3 tempt a child who starts over; the hidden number and the ones past the end tempt the other slips.
  const set = [...new Set([1, 2, 3, ...range(hidden, hidden + loose + 2)])];
  const stones = l.tier <= 1 ? set : shuffle(rng, set);

  const correctId = path.join(">");
  const label = (ids: number[]): string => ids.join(" → ");
  const options: Ask["options"] = [{ id: correctId, label: label(path) }];
  const misconception: Record<string, string> = {};
  for (let i = 0; i < loose; i++) {
    const done = path.slice(0, i);
    for (const bad of stones) {
      if (bad === path[i] || done.includes(bad)) continue;
      const seq = [...done, bad];
      const id = seq.join(">");
      options.push({ id, label: label(seq) });
      // A free stone below the next number is either the leaf's own number or one from before it.
      misconception[id] = bad > path[i]! ? "skip" : bad === hidden ? "again" : "one";
    }
  }
  return {
    game: "leafducks",
    payload: { hidden, loose, stones, words: WORDS },
    correctId,
    options,
    prompt: "leafducks",
    vars: { n: hidden },
    misconception,
  };
}
