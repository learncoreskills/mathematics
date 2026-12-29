import { shuffle, type Rng } from "@learncoreskills/activity-kit";

import { byTier, pick, ri, type Ask, type Level } from "./common.js";

// Little shopkeeper (K money buys things, Mintopia): three friends come to the counter with something in their hand and
// a wish. One coin or note buys one toy, so the child hands each friend as many wished toys as they paid for (perhaps
// none) and waves bye. Tier 1: a coin, a note or an empty hand, one wish. Tier 2: two wishes; a hand may hold leaves,
// shells or flowers, which are not money. Tier 3: three wishes and always three things in the hand, money mixed in.
// Answer: the number of toys given to each friend, `.`-joined.

export type ShopThing = "coin" | "note" | "leaf" | "shell" | "flower";
export type ShopToyKind = "teddy" | "ball" | "car" | "robot" | "drum" | "duck";

export interface ShopCustomer {
  face: string;
  hand: ShopThing[];
  wants: ShopToyKind[];
}

export const TOY_EMOJI: Record<ShopToyKind, string> = { teddy: "🧸", ball: "⚽", car: "🚗", robot: "🤖", drum: "🥁", duck: "🦆" };

const MONEY: ShopThing[] = ["coin", "note"];
const JUNK: ShopThing[] = ["leaf", "shell", "flower"];
export const isMoney = (t: ShopThing): boolean => MONEY.includes(t);

const FACES = ["🐰", "🦊", "🐸", "🐱", "🐵", "🐼"];
const CUSTOMERS = 3;

/** How many money pieces each friend holds: never the same for all three, and each tier asks for its own thinking. */
function rollPaid(rng: Rng, tier: number): number[] {
  const most = byTier(tier, 1, 2, 3);
  for (;;) {
    const paid = Array.from({ length: CUSTOMERS }, () => ri(rng, 0, most));
    if (new Set(paid).size === 1) continue;
    // Tier 2: someone pays nothing and someone pays for only one of their two wishes.
    if (tier === 2 && !(paid.includes(0) && paid.includes(1))) continue;
    // Tier 3: at least one hand mixes money and other things.
    if (tier >= 3 && !paid.some((n) => n > 0 && n < most)) continue;
    return paid;
  }
}

function handFor(rng: Rng, tier: number, paid: number): ShopThing[] {
  // Tier 1: one piece of money or nothing. Tier 2: one or two things. Tier 3: always three.
  const size = tier <= 1 ? paid : tier === 2 ? (paid === 0 ? ri(rng, 1, 2) : ri(rng, paid, 2)) : 3;
  return shuffle(rng, Array.from({ length: size }, (_, i) => pick(rng, i < paid ? MONEY : JUNK)));
}

/** Every `.`-joined string of toy counts, each count 0..most. */
function allCounts(most: number, n: number): number[][] {
  return n === 0 ? [[]] : allCounts(most, n - 1).flatMap((head) => Array.from({ length: most + 1 }, (_, k) => [...head, k]));
}

function slipOf(given: number[], customers: ShopCustomer[]): string {
  for (const [i, c] of customers.entries()) {
    const paid = c.hand.filter(isMoney).length;
    const got = given[i] ?? 0;
    if (got > paid) return c.hand.length > paid ? "not-money" : paid === 0 ? "no-money" : "too-many";
    if (got < paid) return "too-few";
  }
  return "too-few";
}

export function shopkeeper(rng: Rng, l: Level): Ask {
  const wishes = byTier(l.tier, 1, 2, 3);
  const shelf = shuffle(rng, Object.keys(TOY_EMOJI) as ShopToyKind[]).slice(0, 4);
  const faces = shuffle(rng, FACES).slice(0, CUSTOMERS);
  // The queue order is shuffled on its own, so no place in the line is the one that pays.
  const customers: ShopCustomer[] = shuffle(rng, rollPaid(rng, l.tier)).map((paid, i) => ({
    face: faces[i]!,
    hand: handFor(rng, l.tier, paid),
    wants: shuffle(rng, shelf).slice(0, wishes),
  }));
  const correct = customers.map((c) => c.hand.filter(isMoney).length);
  const correctId = correct.join(".");
  const options: Ask["options"] = [];
  const misconception: Record<string, string> = {};
  for (const counts of allCounts(wishes, CUSTOMERS)) {
    const id = counts.join(".");
    options.push({ id, label: counts.join(", ") });
    if (id !== correctId) misconception[id] = slipOf(counts, customers);
  }
  const words = ["shelf", "hand", "empty", "wants", "bag", "back", "bye", "no", "friend", "till", "coin", "note", "leaf", "shell", "flower"];
  return {
    game: "shopkeeper",
    payload: {
      customers,
      toys: shelf.map((kind) => ({ kind, emoji: TOY_EMOJI[kind], name: `§shop.${kind}` })),
      words: Object.fromEntries(words.map((w) => [w, `§shop.${w}`])),
    },
    correctId,
    options,
    prompt: l.tier <= 1 ? "shopkeeper1" : "shopkeeper",
    vars: {},
    title: "mon.shopkeeper",
    misconception,
  };
}
