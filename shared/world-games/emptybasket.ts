import type { Rng } from "@learncoreskills/activity-kit";

import { pick, ri, type Ask, type Level } from "./common.js";

// Empty Basket (zero, Counting Creek): the child feeds a hedgehog apples out of a basket until the hedgehog is full,
// then steps on the number stone (0 first) for how many are in the basket now. Often the basket holds none.
// Tier 1: apples only, 0-4 of them, stones with dots. Tier 2: 0-5 apples beside pears that stay, numerals only.
// Tier 3: the question may be about apples, pears, or bananas, which were never there.

type Fruit = "apple" | "pear" | "banana";

export function emptyBasket(rng: Rng, l: Level): Ask {
  const tier = Math.min(3, Math.max(1, l.tier));
  // Each tier reads its own stretch of the seeded stream, and nearby seeds can start alike.
  for (let skip = 0; skip < 29 + (tier - 1) * 211; skip++) ri(rng, 0, 1);

  const ask: Fruit = tier < 3 ? "apple" : pick(rng, ["apple", "apple", "apple", "pear", "pear", "pear", "banana", "banana"] as const);
  let left: number;
  let apples: number;
  let pears = 0;
  if (tier < 3) {
    const most = tier === 1 ? 4 : 5;
    left = ri(rng, 0, 9) < 4 ? 0 : ri(rng, 1, most - 1);
    // Sometimes there was nothing to begin with: that is zero too.
    if (left === 0) apples = ri(rng, 0, 4) === 0 ? 0 : ri(rng, 1, most);
    else apples = ri(rng, left + 1, most);
    if (tier === 2) pears = ri(rng, 1, 3);
  } else {
    left = ask === "apple" && ri(rng, 0, 2) === 0 ? 0 : ri(rng, ask === "apple" ? 1 : 0, 3);
    apples = left + ri(rng, 1, 2);
    pears = ri(rng, 1, ask === "pear" ? 4 : 3);
  }
  const eats = apples - left;
  const answer = ask === "apple" ? left : ask === "pear" ? pears : 0;
  const stones = Array.from({ length: tier === 1 ? 4 : 5 }, (_, i) => i);

  const slip = (n: number): string => {
    if (n === 0) return "some";
    if (ask === "banana") return "never";
    if (answer === 0) return n === eats ? "eaten" : "nothing";
    if (ask === "pear" && n === left) return "other";
    if (pears > 0 && n === left + pears) return "both";
    return "count";
  };

  return {
    game: "emptybasket",
    payload: {
      apples,
      pears,
      eats,
      ask,
      stones,
      dots: tier === 1,
      words: {
        basket: "§emptybasket.basket",
        hedgehog: "§emptybasket.hedgehog",
        apple: "§emptybasket.apple",
        pear: "§emptybasket.pear",
        banana: "§emptybasket.banana",
        hungry: "§emptybasket.hungry",
        yum: "§emptybasket.yum",
        full: "§emptybasket.full",
        none: "§emptybasket.none",
        only: "§emptybasket.only",
        stones: "§emptybasket.stones",
      },
    },
    correctId: String(answer),
    options: stones.map((n) => ({ id: String(n), label: String(n) })),
    prompt: `emptybasket.${ask}`,
    vars: {},
    title: "ns.emptybasket",
    misconception: Object.fromEntries(stones.filter((n) => n !== answer).map((n) => [String(n), slip(n)])),
  };
}
