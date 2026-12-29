import { type Rng } from "@learncoreskills/activity-kit";

import { pick, ri, tagWrong, uniqOpts, type Ask, type Level } from "./common.js";

/**
 * Give Me Some: a creek animal asks for an exact number of treats and the child drops them into its basket one by one.
 * Tier 1: 1 to 5, with dots on the request. Tier 2: 6 to 10, numeral only. Tier 3: two kinds of treat, each its own
 * number, in a basket with a lid. The answer is the count given of each kind (`7` or `3,5`).
 */
export const FEED_TREATS = { bone: "🦴", fish: "🐟", carrot: "🥕", berry: "🍓", acorn: "🌰", apple: "🍎" } as const;
export type FeedTreat = keyof typeof FEED_TREATS;

export const FEED_ANIMALS = { dog: "🐶", otter: "🦦", rabbit: "🐰", turtle: "🐢", squirrel: "🐿️", bear: "🐻" } as const;
export type FeedAnimal = keyof typeof FEED_ANIMALS;

const ONE: readonly [FeedAnimal, FeedTreat][] = [["dog", "bone"], ["otter", "fish"], ["rabbit", "carrot"], ["turtle", "berry"], ["squirrel", "acorn"]];
const TWO: readonly [FeedAnimal, FeedTreat, FeedTreat][] = [["bear", "fish", "berry"], ["rabbit", "carrot", "apple"], ["squirrel", "acorn", "apple"], ["turtle", "berry", "apple"]];

/** How many of one kind the basket takes. The same for every question of a tier, so it never hints at the number. */
export const feedCap = (tier: number): number => (tier <= 1 ? 8 : tier === 2 ? 13 : 9);

const range = (cap: number): number[] => Array.from({ length: cap + 1 }, (_, i) => i);

export function feed(rng: Rng, { tier }: Level): Ask {
  const cap = feedCap(tier);
  let animal: FeedAnimal;
  let treats: FeedTreat[];
  let wants: number[];
  if (tier <= 2) {
    const [who, treat] = pick(rng, ONE);
    animal = who;
    treats = [treat];
    wants = [tier <= 1 ? ri(rng, 1, 5) : ri(rng, 6, 10)];
  } else {
    const [who, first, second] = pick(rng, TWO);
    animal = who;
    treats = [first, second];
    const a = ri(rng, 2, 7);
    // A different second number, so the two requests can be mixed up and caught.
    const b = pick(rng, [2, 3, 4, 5, 6, 7].filter((n) => n !== a));
    wants = [a, b];
  }
  const correct = wants.join(",");

  const slips: [string, string][] = [];
  if (wants.length === 1) {
    const want = wants[0]!;
    for (const n of range(cap)) {
      if (n === want) continue;
      slips.push([String(n), n === want - 1 ? "one-short" : n === want + 1 ? "one-over" : n < want ? "too-few" : "too-many"]);
    }
  } else {
    const [a, b] = [wants[0]!, wants[1]!];
    for (const x of range(cap)) {
      for (const y of range(cap)) {
        if (x === a && y === b) continue;
        let tag: string;
        if (x === b && y === a) tag = "swapped";
        else if (x === a || y === b) tag = x < a || y < b ? "kind-short" : "kind-over";
        else if (x < a && y < b) tag = "too-few";
        else if (x > a && y > b) tag = "too-many";
        else tag = "mixed";
        slips.push([`${String(x)},${String(y)}`, tag]);
      }
    }
  }

  const question: Ask = {
    game: "feedbowl",
    payload: {
      face: FEED_ANIMALS[animal],
      asks: treats.map((treat, i) => ({
        emoji: FEED_TREATS[treat],
        want: wants[i]!,
        words: { want: `§feed.want.${treat}`, add: `§feed.add.${treat}`, take: `§feed.take.${treat}` },
      })),
      dots: tier <= 1,
      lid: tier >= 3,
      cap,
      words: {
        say: tier >= 3 ? "§feed.say.lid" : "§feed.say",
        basket: "§feed.basket",
        peek: "§feed.peek",
        hide: "§feed.hide",
        added: "§feed.added",
        taken: "§feed.taken",
        check: "§feed.check",
      },
    },
    correctId: correct,
    options: uniqOpts([correct, ...slips.map(([id]) => id)]),
    prompt: `${tier >= 3 ? "feed2" : "feed"}.${animal}`,
    vars: wants.length === 1 ? { n: wants[0]! } : { a: wants[0]!, b: wants[1]! },
    title: "ns.feedbowl",
  };
  return tagWrong(question, slips);
}
