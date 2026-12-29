import { shuffle, type Rng } from "@learncoreskills/activity-kit";

import { COINS, NOTES, TOYS, slipOf, type Money } from "./coinShop.js";
import { byTier, ri, type Ask, type Level } from "./common.js";

// Coin Memory (K local coins, Mintopia): face-down money in one row, face-down toys with a price picture in the other.
// The child flips one of each and decides: the same money (the toy is paid) or not (turn both back).
// Tier 1: three very different pieces, exact copies. Tier 2: four pieces that look alike in one way, money lying turned.
// Tier 3: five pieces, price pictures drawn without colour, so size, shape and drawing decide. A note is always in play.
// Answer: the ids of all the money, sorted and `+`-joined; a wrong claim sends `money~picture`.

/** How many of size, shape and drawing two pieces of one kind share. */
const sameShape = (a: Money, b: Money): number =>
  [a.big === b.big, a.emblem === b.emblem, a.kind === "coin" && b.kind === "coin" && a.edge === b.edge].filter(Boolean).length;

function rollSet(rng: Rng, tier: number): Money[] {
  const coinCount = byTier(tier, 2, 3, 3);
  const noteCount = byTier(tier, 1, 1, 2);
  for (;;) {
    const coins = shuffle(rng, COINS).slice(0, coinCount);
    const notes = shuffle(rng, NOTES).slice(0, noteCount);
    const set = [...coins, ...notes];
    const partner = (p: Money, ok: (o: Money) => boolean): boolean => set.some((o) => o !== p && o.kind === p.kind && ok(o));
    if (tier <= 1) {
      // Nothing in common: different drawings and different colours.
      if (new Set(set.map((m) => m.emblem)).size === set.length && new Set(set.map((m) => m.colour)).size === set.length) return set;
    } else if (tier === 2) {
      if (coins.every((c) => partner(c, (o) => o.colour === c.colour || o.emblem === c.emblem))) return set;
    } else if (coins.every((c) => partner(c, (o) => sameShape(c, o) === 2)) && notes.every((n) => partner(n, (o) => sameShape(n, o) === 1))) {
      return set;
    }
  }
}

export function coinPairs(rng: Rng, l: Level): Ask {
  const tier = byTier(l.tier, 1, 2, 3);
  const set = rollSet(rng, tier);
  const coins = shuffle(rng, set);
  const tags = shuffle(rng, set);
  const toys = shuffle(rng, TOYS).slice(0, set.length);
  const turns = coins.map(() => (tier === 1 ? 0 : ri(rng, 2, 10) * 30));
  const correctId = set.map((m) => m.id).sort().join("+");

  const options: Ask["options"] = [{ id: correctId, label: correctId }];
  const misconception: Record<string, string> = {};
  for (const money of coins) {
    for (const tag of tags) {
      if (money.id === tag.id) continue;
      const id = `${money.id}~${tag.id}`;
      options.push({ id, label: id });
      misconception[id] = slipOf(money, tag);
    }
  }

  const words = [
    "moneyRow", "toyRow", "moneyCard", "toyCard", "down", "paid", "same", "turnBack", "found", "price", "coin", "note",
    "small", "big", "copper", "silver", "gold", "green", "blue", "pink", "round", "hex", "hole", "star", "fish", "leaf", "moon",
  ];
  return {
    game: "coinpairs",
    payload: {
      coins,
      turns,
      tags,
      toys: toys.map((emoji) => ({ emoji, name: `§cm.t${TOYS.indexOf(emoji) + 1}` })),
      sketch: tier === 3,
      words: Object.fromEntries(words.map((w) => [w, `§cm.${w}`])),
    },
    correctId,
    options: shuffle(rng, options),
    prompt: tier === 3 ? "coinPairsSketch" : "coinPairs",
    vars: {},
    title: "mon.coinPairs",
    misconception,
  };
}
