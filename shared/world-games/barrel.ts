import { type Rng } from "@learncoreskills/activity-kit";

import { byTier, ri, type Ask, type Level } from "./common.js";

// One Fewer Barrel (take-from stories within 10, Plus Pier). The child acts out "one rolls away" and names what is left.
// Tier 1: 1 to 5 barrels on the dock, the child rolls one off and taps the number left (1 barrel leaves none).
// Tier 2: 6 to 10 barrels in two rows of five.
// Tier 3: 2 to 10 barrels hidden in a ship; two roll out one after the other and the child names what is left each time.
// Answers: tiers 1-2 "rolled:left" (rolled is capped at 2, meaning "two or more"); tier 3 "left1:left2".

export function barrel(rng: Rng, l: Level): Ask {
  const hidden = l.tier >= 3;
  const n = byTier(l.tier, ri(rng, 1, 5), ri(rng, 6, 10), ri(rng, 2, 10));
  const max = byTier(l.tier, 5, 10, 10);
  const numbers = Array.from({ length: max + 1 }, (_, i) => i);
  const correctId = hidden ? `${n - 1}:${n - 2}` : `1:${n - 1}`;
  const options: { id: string; label: string }[] = [];
  const misconception: Record<string, string> = {};
  for (const x of hidden ? numbers : [0, 1, 2]) {
    for (const y of numbers) {
      const id = `${x}:${y}`;
      options.push({ id, label: id });
      if (id === correctId) continue;
      if (hidden) {
        misconception[id] =
          x === n - 1 ? (y === x ? "same-again" : "second-count") : x === n ? "said-start" : x === n + 1 ? "counted-up" : "first-count";
      } else {
        misconception[id] = x === 0 ? "no-roll" : x === 2 ? "extra-roll" : y === n ? "said-start" : y === n + 1 ? "counted-up" : "miscount";
      }
    }
  }
  return {
    game: "barrel",
    payload: {
      count: n,
      hidden,
      numbers,
      words: {
        dock: "§barrel.dock",
        ship: "§barrel.ship",
        sea: "§barrel.sea",
        barrel: "§barrel.name",
        how: hidden ? "§barrel.howShip" : "§barrel.how",
        roll: "§barrel.roll",
        rollMore: "§barrel.rollMore",
        number: "§barrel.number",
        left: "§barrel.left",
        first: "§barrel.first",
        then: "§barrel.then",
        rolled: "§barrel.rolled",
      },
    },
    correctId,
    options,
    prompt: hidden ? "barrel.ship" : n === 1 ? "barrel.one" : "barrel.dock",
    vars: { n },
    title: "op.barrel",
    misconception,
  };
}
