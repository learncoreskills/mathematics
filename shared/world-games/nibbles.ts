import { shuffle, type Rng } from "@learncoreskills/activity-kit";

import { byTier, pick, ri, type Ask, type Level } from "./common.js";

// Guess the Nibbles (K take-from stories within 10): a monkey is about to eat some snacks. The child first fills a box
// with as many snacks as will be left, then the monkey eats and the two can be compared. Tier 1 "show" (3-5 snacks):
// the plate shows the snacks and the monkey's order shows one bite per snack. Tier 2 "count" (6-8): the order is a
// numeral only. Tier 3 "lid" (7-10): the plate is covered, so only the two numbers of the story are there.

export type NibbleMode = "show" | "count" | "lid";

/** The box always holds ten, so its size never hints at the answer. */
export const NIBBLE_BOX = 10;

const SNACKS = [
  ["banana", "🍌"],
  ["mango", "🥭"],
  ["berry", "🍓"],
] as const;

export function nibbles(rng: Rng, l: Level): Ask {
  const tier = Math.min(3, Math.max(1, l.tier));
  const mode = byTier<NibbleMode>(tier, "show", "count", "lid");
  const lo = byTier(tier, 3, 6, 7);
  const hi = byTier(tier, 5, 8, 10);
  const leastEaten = byTier(tier, 1, 2, 2);
  // The answer is drawn first, so that neighbouring seeds (the samples) differ in it.
  const fewest = byTier(tier, 1, 0, 0);
  const most = byTier(tier, 4, 6, 8);
  const left = fewest + (ri(rng, 0, 99) % (most - fewest + 1));
  // Never half: then the monkey's number would be the answer.
  const totals: number[] = [];
  for (let t = lo; t <= hi; t++) if (t - left >= leastEaten && t !== left * 2) totals.push(t);
  const total = totals[ri(rng, 0, totals.length - 1)]!;
  const take = total - left;
  const [snack, icon] = pick(rng, SNACKS);
  const gone = shuffle(rng, Array.from({ length: total }, (_, i) => i))
    .slice(0, take)
    .sort((a, b) => a - b);

  const options: Ask["options"] = [];
  const misconception: Record<string, string> = {};
  for (let n = 0; n <= NIBBLE_BOX; n++) {
    const id = String(n);
    options.push({ id, label: id });
    if (n === left) continue;
    misconception[id] =
      n === total ? "start" : n === take ? "eaten" : Math.abs(n - left) === 1 ? "close" : n < left ? "few" : "many";
  }

  return {
    game: "nibbles",
    payload: {
      mode,
      total,
      take,
      gone,
      icon,
      box: NIBBLE_BOX,
      words: {
        plate: "§nb.plate",
        lid: "§nb.lid",
        monkey: "§nb.monkey",
        box: "§nb.box",
        add: "§nb.add",
        remove: "§nb.remove",
        holds: "§nb.holds",
        ate: "§nb.ate",
        snack: "§nb.snack",
      },
    },
    correctId: String(left),
    options,
    prompt: `nibbles.${mode}`,
    vars: { a: total, b: take, $snack: `nb.many.${snack}` },
    title: "op.nibbles",
    misconception,
  };
}
