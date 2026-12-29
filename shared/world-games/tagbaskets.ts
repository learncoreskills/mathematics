import { shuffle, type Rng } from "@learncoreskills/activity-kit";

import { byTier, pick, ri, type Ask, type Level } from "./common.js";

// Tag the baskets (math words in play, Puzzleton): two baskets of puzzle pieces, mine and Fox's. The child puts one
// word card on EACH basket: more, fewer, or same / equal. Tier 1: up to 6 pieces in matching rows, so extra pieces
// stick out. Tier 2: up to 8 pieces, scattered. Tier 3: up to 10, one apart or equal, and one basket has big pieces
// and the other small ones (drawn independently of the count), so looking full is not the same as having more.

export type BasketWord = "more" | "fewer" | "same" | "equal";

export interface TagBasket {
  owner: string;
  face: string;
  /** The grid cell (4 per row) of each piece. */
  cells: number[];
  size: "big" | "mid" | "small";
}

const upTo = (n: number): number[] => Array.from({ length: n }, (_, i) => i);

/** How many pieces each basket holds: `kind` 0 = left has more, 1 = right has more, 2 = equal. */
function counts(rng: Rng, tier: number, kind: number): [number, number] {
  const lo = byTier(tier, 1, 3, 4);
  const hi = byTier(tier, 6, 8, 10);
  if (kind === 2) {
    const n = ri(rng, lo, hi);
    return [n, n];
  }
  const least = byTier(tier, 2, 1, 1);
  const small = ri(rng, lo, hi - least);
  const big = small + ri(rng, least, Math.min(byTier(tier, 5, 3, 1), hi - small));
  return kind === 0 ? [big, small] : [small, big];
}

export function tagBaskets(rng: Rng, l: Level): Ask {
  // A seed draws the same numbers at every tier, so the tiers mirror the fuller side and swap the equality word:
  // one seed then does not always teach "more is on the right" or "the word same is the right one".
  const drawn = ri(rng, 0, 2);
  const kind = drawn < 2 && l.tier === 2 ? 1 - drawn : drawn;
  const [a, b] = counts(rng, l.tier, kind);
  // The equality word is drawn for every round, equal or not: it is as often the answer as the unused card.
  const equalWords: BasketWord[] = l.tier <= 1 ? ["same", "equal"] : ["equal", "same"];
  const level = pick(rng, equalWords);
  const bigLeft = rng() < 0.5;
  const size = (left: boolean): TagBasket["size"] => (l.tier < 3 ? "mid" : left === bigLeft ? "big" : "small");
  const cells = (n: number): number[] => (l.tier <= 1 ? upTo(n) : shuffle(rng, upTo(16)).slice(0, n));
  const baskets: TagBasket[] = [
    { owner: "§tb.me", face: "🙂", cells: cells(a), size: size(true) },
    { owner: "§tb.fox", face: "🦊", cells: cells(b), size: size(false) },
  ];
  const words: BasketWord[] = ["more", "fewer", level];
  const truth: BasketWord[] = kind === 2 ? [level, level] : kind === 0 ? ["more", "fewer"] : ["fewer", "more"];
  const correctId = truth.join(",");
  const options: Ask["options"] = [];
  const misconception: Record<string, string> = {};
  for (const x of words) {
    for (const y of words) {
      const id = `${x},${y}`;
      options.push({ id, label: `§tb.w.${x} + §tb.w.${y}` });
      if (id === correctId) continue;
      misconception[id] = kind === 2 ? "missed-equal" : x === level || y === level ? "not-equal" : x === y ? "one-each" : "swapped";
    }
  }
  return {
    game: "tagbaskets",
    payload: {
      baskets,
      cards: shuffle(rng, words).map((w) => ({ id: w, name: `§tb.w.${w}` })),
      words: { cards: "§tb.cards", empty: "§tb.empty", piece: "§tb.piece", lang: "§tb.lang" },
    },
    correctId,
    options: shuffle(rng, options),
    prompt: "basketTags",
    vars: {},
    title: "psr.basketTags",
    misconception,
  };
}
