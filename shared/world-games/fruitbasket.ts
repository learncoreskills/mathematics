import { shuffle, type Rng } from "@learncoreskills/activity-kit";

import { byTier, opts, ri, type Ask, type Level } from "./common.js";

/** No total and no choice goes above this. */
const TOP = 10;

// Fruit Basket Count (one word per object, cardinality): the child moves each fruit into a basket, one at a time,
// then says how many are in it. Answer id: the total.
// Tier 1: one pile (2-5), a voice counts, the fruit stays in sight. Tier 2: two piles (4-8), the voice counts, then a
// cloth covers the basket, so the last number said must be remembered. Tier 3: three piles (6-10), no voice and the
// cloth is on from the start, so the child counts every fruit alone.

const SPOTS = ["tree", "grass", "log"] as const;
const FRUIT = [
  ["apple", "🍎"],
  ["pear", "🍐"],
  ["orange", "🍊"],
  ["strawberry", "🍓"],
  ["lemon", "🍋"],
  ["peach", "🍑"],
] as const;

/** `parts` pile sizes of at least two each that add up to `total`. */
function split(rng: Rng, total: number, parts: number): number[] {
  const sizes = Array.from({ length: parts }, () => 2);
  for (let spare = total - 2 * parts; spare > 0; spare--) sizes[ri(rng, 0, parts - 1)]! += 1;
  return sizes;
}

export function fruitBasket(rng: Rng, l: Level): Ask {
  const parts = byTier(l.tier, 1, 2, 3);
  // The fruit is drawn first: the very first draw is nearly the same for neighbouring seeds, so it must not set the total.
  const kinds = shuffle(rng, [...FRUIT]).slice(0, parts);

  // Choices are a run of neighbouring numbers up to 10. The right one's place in the run is drawn first, so each
  // place is as likely as any other; then a total that fits that place.
  const n = byTier(l.tier, 3, 4, 4);
  const rank = ri(rng, 0, n - 1);
  const total = ri(rng, Math.max(byTier(l.tier, 2, 4, 6), rank + 1), Math.min(byTier(l.tier, 5, 8, 10), TOP - (n - 1 - rank)));
  const choices = Array.from({ length: n }, (_, i) => total - rank + i);
  const sizes = parts === 1 ? [total] : split(rng, total, parts);
  const piles = sizes.map((count, i) => {
    const [kind, emoji] = kinds[i]!;
    return { spot: SPOTS[i]!, spotName: `§basket.spot.${SPOTS[i]!}`, name: `§basket.fruit.${kind}`, emoji, count };
  });

  const misconception: Record<string, string> = {};
  for (const c of choices) {
    if (c !== total) misconception[String(c)] = parts > 1 && sizes.includes(c) ? "group" : c < total ? "low" : "high";
  }

  const word = (key: string): string => `§basket.${key}`;
  return {
    game: "fruitbasket",
    payload: {
      piles,
      choices,
      counted: Array.from({ length: total }, (_, i) => `⟦w:${i + 1}⟧`),
      voice: l.tier <= 2,
      cover: byTier(l.tier, "never", "end", "always"),
      words: {
        lang: word("lang"),
        put: word("put"),
        inside: word("inside"),
        basket: word("basket"),
        covered: word("covered"),
        again: word("again"),
        ask: word("ask"),
      },
    },
    correctId: String(total),
    options: opts(choices.map(String)),
    prompt: byTier(l.tier, "fruit.one", "fruit.two", "fruit.hide"),
    vars: {},
    title: "ns.fruitbasket",
    misconception,
  };
}
