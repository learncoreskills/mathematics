import { shuffle, type Rng } from "@learncoreskills/activity-kit";

import { byTier, pick, ri, type Ask, type Level } from "./common.js";

// Coin Shop (K local coins, Mintopia): three toys, each with a picture of its price. The child finds that very coin or
// note in the purse and hands it over. A piece of money looks the same everywhere: colour, size, edge and drawing.
// Tier 1: four very different pieces, the price picture is an exact copy. Tier 2: six pieces that look alike in one way,
// lying turned in the purse. Tier 3: the price picture is a grey rubbing, so only size, edge and drawing can be used.
// Answer: the id of the piece handed over for each toy, `.`-joined.

export type Metal = "copper" | "silver" | "gold";
export type Paper = "green" | "blue" | "pink";
export type Edge = "round" | "hex" | "hole";
export type Emblem = "star" | "fish" | "leaf" | "moon";

export type Money =
  | { id: string; kind: "coin"; colour: Metal; big: boolean; edge: Edge; emblem: Emblem }
  | { id: string; kind: "note"; colour: Paper; big: boolean; emblem: Emblem };

const coin = (id: string, colour: Metal, big: boolean, edge: Edge, emblem: Emblem): Money => ({ id, kind: "coin", colour, big, edge, emblem });
const note = (id: string, colour: Paper, big: boolean, emblem: Emblem): Money => ({ id, kind: "note", colour, big, emblem });

export const COINS: Money[] = [
  coin("c1", "copper", false, "round", "star"),
  coin("c2", "copper", true, "round", "fish"),
  coin("c3", "silver", false, "round", "fish"),
  coin("c4", "silver", true, "round", "star"),
  coin("c5", "gold", false, "hex", "leaf"),
  coin("c6", "gold", true, "round", "leaf"),
  coin("c7", "silver", true, "hex", "moon"),
  coin("c8", "copper", false, "hole", "moon"),
  coin("c9", "gold", true, "hex", "star"),
  coin("c10", "gold", false, "hex", "moon"),
];

export const NOTES: Money[] = [
  note("n1", "green", false, "leaf"),
  note("n2", "blue", true, "fish"),
  note("n3", "pink", false, "star"),
  note("n4", "green", true, "star"),
  note("n5", "blue", false, "moon"),
];

export const TOYS = ["🧸", "⚽", "🚗", "🤖", "🥁", "🦆", "🪁", "🎲"];

export interface CoinShopThing {
  emoji: string;
  name: string;
}

const edgeOf = (m: Money): string => (m.kind === "coin" ? m.edge : "note");

/** How many of the features a child can see two pieces share (colour is not seen on a rubbing). */
function alike(a: Money, b: Money, rubbing: boolean): number {
  if (a.kind !== b.kind) return 0;
  const same = [a.emblem === b.emblem, a.big === b.big, a.kind === "coin" && edgeOf(a) === edgeOf(b), !rubbing && a.colour === b.colour];
  return same.filter(Boolean).length;
}

function rollEasy(rng: Rng): { purse: Money[]; prices: Money[] } {
  for (;;) {
    const coins = shuffle(rng, COINS).slice(0, 3);
    const paper = pick(rng, NOTES);
    const purse = [...coins, paper];
    if (new Set(coins.map((c) => c.colour)).size < 3 || new Set(purse.map((m) => m.emblem)).size < 4) continue;
    return { purse, prices: [...shuffle(rng, coins).slice(0, 2), paper] };
  }
}

/** Two coins and one note to pay; every one of them has a look-alike lying in the purse. */
function rollHard(rng: Rng, rubbing: boolean): { purse: Money[]; prices: Money[] } {
  for (;;) {
    const coins = shuffle(rng, COINS).slice(0, 4);
    const notes = shuffle(rng, NOTES).slice(0, 2);
    const prices = [...coins.slice(0, 2), notes[0]!];
    const purse = [...coins, ...notes];
    // Grey rubbing: coins need a look-alike sharing two of size, edge and drawing; notes one of size and drawing.
    const fair = prices.every((p) => purse.some((o) => o !== p && alike(p, o, rubbing) >= (rubbing && p.kind === "coin" ? 2 : 1)));
    // Coloured tags: a coin's look-alike shares its colour or its drawing, not merely its size.
    const close = rubbing || prices.every((p) => purse.some((o) => o !== p && o.kind === p.kind && (o.colour === p.colour || o.emblem === p.emblem)));
    if (fair && close) return { purse, prices };
  }
}

/** The first thing that differs between the piece handed over and the price picture. */
export function slipOf(given: Money, price: Money): string {
  if (given.kind !== price.kind) return "not-kind";
  if (given.emblem !== price.emblem) return "drawing";
  if (given.big !== price.big) return "size";
  if (edgeOf(given) !== edgeOf(price)) return "edge";
  return "colour";
}

export function coinShop(rng: Rng, l: Level): Ask {
  const tier = byTier(l.tier, 1, 2, 3);
  const rolled = tier === 1 ? rollEasy(rng) : rollHard(rng, tier === 3);
  const purse = shuffle(rng, rolled.purse);
  const prices = shuffle(rng, rolled.prices);
  const toys = shuffle(rng, TOYS).slice(0, prices.length);
  // Turned pieces (tier 2 and 3) are never turned so little that they look straight.
  const turns = purse.map(() => (tier === 1 ? 0 : ri(rng, 2, 10) * 30));
  const correct = prices.map((p) => p.id);
  const correctId = correct.join(".");

  let hands: Money[][] = [[]];
  for (let i = 0; i < prices.length; i++) hands = hands.flatMap((head) => purse.map((m) => [...head, m]));
  const options: Ask["options"] = [];
  const misconception: Record<string, string> = {};
  for (const hand of hands) {
    const id = hand.map((m) => m.id).join(".");
    options.push({ id, label: id });
    if (id === correctId) continue;
    const at = hand.findIndex((m, i) => m.id !== prices[i]!.id);
    misconception[id] = slipOf(hand[at]!, prices[at]!);
  }

  const words = [
    "purse", "hand", "empty", "price", "give", "back", "toy", "coin", "note", "rubbing", "small", "big",
    "copper", "silver", "gold", "green", "blue", "pink", "round", "hex", "hole", "star", "fish", "leaf", "moon",
  ];
  return {
    game: "coinshop",
    payload: {
      purse,
      turns,
      prices,
      toys: toys.map((emoji) => ({ emoji, name: `§cs.t${TOYS.indexOf(emoji) + 1}` })),
      rubbing: tier === 3,
      words: Object.fromEntries(words.map((w) => [w, `§cs.${w}`])),
    },
    correctId,
    options,
    prompt: tier === 3 ? "coinShopRub" : "coinShop",
    vars: {},
    title: "mon.coinShop",
    misconception,
  };
}
