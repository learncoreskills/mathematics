import { shuffle, type Rng } from "@learncoreskills/activity-kit";

import { pick, type Ask, type Level } from "./common.js";

// Deal Out the Feast (fair shares between 2 or 3, Operon Isles K): a pile of fruit and 2 or 3 island friends with a plate
// each. The child deals one piece at a time to a friend's plate (and can take one back) until the pile is empty, and
// every plate must hold the same. Then they say how many each friend has ("6 for 2 friends: 3 each").
// Half the rounds start with the plates empty ("fresh"); in the other half a friend has already grabbed too many
// ("greedy"), so the child must notice the unequal plates and take the extra back before dealing the rest.
// Answer: the number each friend has ("3"). Pressing "I'm done" with unequal plates answers "oneMore" (the biggest plate
// is one more than the smallest) or "manyMore" (two or more), the two slips of an unfair share.
// Tier 1: 2 friends, 4 to 10 pieces, each plate shows its number as well as its pieces, a friend holds 1 too many.
// Tier 2: 2 or 3 friends, 6 to 12 pieces, plates show pieces only, a friend holds 1 or 2 too many.
// Tier 3: 2 or 3 friends, 9 to 16 pieces, the rest of the pile sits in a sack that shows only its number, 1 to 3 too many.

export type DealVerdict = "fair" | "oneMore" | "manyMore";

/** Reads the plates when the child says "I'm done": all the same, or the gap between the biggest and the smallest. */
export function judgeDeal(plates: readonly number[]): DealVerdict {
  const gap = Math.max(...plates) - Math.min(...plates);
  return gap === 0 ? "fair" : gap === 1 ? "oneMore" : "manyMore";
}

export interface DealCase {
  /** Friends, 2 or 3. */
  p: number;
  /** Pieces each friend gets when shared fairly. */
  each: number;
  /** All the pieces: p x each. */
  n: number;
  /** What is on each plate at the start. */
  plates: number[];
  /** Pieces still in the pile at the start. */
  pile: number;
  /** True when one plate already holds more than its fair share. */
  greedy: boolean;
}

/** Pieces per friend for a tier and a number of friends. */
export function shareRange(tier: number, p: number): [number, number] {
  if (tier <= 1) return [2, 5];
  if (tier === 2) return p === 2 ? [3, 6] : [2, 4];
  return p === 2 ? [5, 8] : [3, 5];
}

const MODES = ["count", "plain", "sack"] as const;

// Cut into slices so that neighbouring seeds, such as 1 and 2, roll different numbers.
const slice = (rng: Rng, lo: number, hi: number): number => lo + (Math.floor(rng() * (hi - lo + 1) * 7) % (hi - lo + 1));

export function dealCase(rng: Rng, tier: number): DealCase {
  const t = Math.min(3, Math.max(1, tier));
  const p = t === 1 ? 2 : slice(rng, 2, 3);
  const [lo, hi] = shareRange(t, p);
  const each = slice(rng, lo, hi);
  const n = p * each;
  const greedy = slice(rng, 0, 1) === 1;
  if (!greedy) return { p, each, n, plates: Array.from({ length: p }, () => 0), pile: n, greedy };

  // One friend holds `each + s`; the others hold less than their share, and at least one piece is still in the pile.
  const s = slice(rng, 1, t);
  const maxSum = Math.min((p - 1) * (each - 1), (p - 1) * each - s - 1);
  const others: number[] = Array.from({ length: p - 1 }, () => 0);
  for (let k = slice(rng, 0, maxSum); k > 0; k--) {
    const room = others.map((c, i) => ({ c, i })).filter((x) => x.c < each - 1);
    const at = room[slice(rng, 0, room.length - 1)]!.i;
    others[at] = others[at]! + 1;
  }
  const at = slice(rng, 0, p - 1);
  const plates = [...others.slice(0, at), each + s, ...others.slice(at)];
  return { p, each, n, plates, pile: n - plates.reduce((a, b) => a + b, 0), greedy };
}

const FOODS = [
  { icon: "🥥", key: "dl.item.coco" },
  { icon: "🍍", key: "dl.item.pine" },
  { icon: "🍌", key: "dl.item.banana" },
  { icon: "🐟", key: "dl.item.fish" },
] as const;
const FRIENDS = [
  { icon: "🦀", id: "crab" },
  { icon: "🐢", id: "turtle" },
  { icon: "🦜", id: "parrot" },
] as const;

export function dealOut(rng: Rng, l: Level): Ask {
  const tier = Math.min(3, Math.max(1, l.tier));
  const c = dealCase(rng, tier);
  const food = pick(rng, FOODS);
  const friends = shuffle(rng, [...FRIENDS]).slice(0, c.p);

  // Three wrong numbers: the whole pile always, then two of the near misses. The right one is not always in the same place.
  const near = shuffle(rng, [
    { v: c.each + 1, tag: "offOne" },
    { v: c.each - 1, tag: "offOne" },
    { v: c.each + 2, tag: "off" },
    { v: c.each - 2, tag: "off" },
  ]).filter((x) => x.v >= 1 && x.v !== c.n);
  const wrong = [{ v: c.n, tag: "whole" }, ...near.slice(0, 2)];
  const nums = shuffle(rng, [c.each, ...wrong.map((w) => w.v)]);

  return {
    game: "dealout",
    payload: {
      mode: MODES[tier - 1]!,
      icon: food.icon,
      plates: c.plates,
      pile: c.pile,
      nums,
      friends: friends.map((f) => ({ icon: f.icon, name: `§dl.n.${f.id}`, give: `§dl.give.${f.id}`, take: `§dl.take.${f.id}` })),
      words: {
        how: "§dl.how",
        finish: "§dl.finish",
        pile: "§dl.pile",
        sack: "§dl.sack",
        done: "§dl.done",
        ask: "§dl.ask",
        each: "§dl.each",
      },
    },
    correctId: String(c.each),
    options: [
      ...nums.map((v) => ({ id: String(v), label: String(v) })),
      { id: "oneMore", label: "§dl.opt.oneMore" },
      { id: "manyMore", label: "§dl.opt.manyMore" },
    ],
    prompt: `dealout.t${String(tier)}.${c.greedy ? "greedy" : "fresh"}`,
    vars: { n: c.n, p: c.p, e: c.each, $it: food.key },
    title: "op.dealout",
    misconception: {
      ...Object.fromEntries(wrong.map((w) => [String(w.v), w.tag])),
      oneMore: "oneMore",
      manyMore: "manyMore",
    },
  };
}
