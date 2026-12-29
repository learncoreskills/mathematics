import { shuffle, type Rng } from "@learncoreskills/activity-kit";

import { ri, type Ask, type Level } from "./common.js";

// Coin or Free? (money buys things, K): things float in one at a time and the child gives a coin for those that are
// sold and leaves the free ones on the grass. Tier 1: shop goods against sky and hugs (5 things). Tier 2: 6 things,
// with things you pay for but cannot hold (rides, a haircut) and free things you can hold (a leaf, a pebble). Tier 3:
// the same thing shown in two places (a shell at the shop and on the beach), so the place has to be read too.

export interface CoinFreeThing {
  id: string;
  emoji: string;
  /** The thing's name, a strings token. */
  name: string;
  /** Where it is (tier 3 pairs). */
  place?: { emoji: string; name: string };
}

interface Card extends CoinFreeThing {
  paid: boolean;
}

const card = (id: string, emoji: string, paid: boolean): Card => ({ id, emoji, name: `§cf.${id}`, paid });

const GOODS = [card("teddy", "🧸", true), card("ball", "⚽", true), card("bread", "🍞", true), card("icecream", "🍦", true), card("crayons", "🖍️", true), card("socks", "🧦", true)];
const SKY = [card("sun", "☀️", false), card("cloud", "☁️", false), card("rainbow", "🌈", false), card("moon", "🌙", false), card("star", "⭐", false)];
const HUG = card("hug", "🤗", false);
const SERVICES = [card("bus", "🚌", true), card("haircut", "💇", true), card("carousel", "🎠", true), card("train", "🚂", true), card("cinema", "🎬", true)];
const FINDS = [card("leaf", "🍃", false), card("pebble", "🪨", false), card("snowflake", "❄️", false)];
const KIND = [card("wave", "👋", false), card("smile", "😊", false), HUG];

const at = (base: string, emoji: string, where: "shop" | "beach" | "meadow" | "tree", placeEmoji: string): Card => ({
  id: `${base}-${where}`,
  emoji,
  name: `§cf.${base}`,
  place: { emoji: placeEmoji, name: `§cf.at.${where}` },
  paid: where === "shop",
});

const PAIRS: [Card, Card][] = [
  [at("shell", "🐚", "shop", "🏪"), at("shell", "🐚", "beach", "🏖️")],
  [at("flower", "🌷", "shop", "🏪"), at("flower", "🌷", "meadow", "🌾")],
  [at("apple", "🍎", "shop", "🏪"), at("apple", "🍎", "tree", "🌳")],
];

const some = <T>(rng: Rng, list: T[], n: number): T[] => shuffle(rng, list).slice(0, n);

function cardsFor(rng: Rng, tier: number): Card[] {
  if (tier <= 1) {
    const paid = ri(rng, 2, 3);
    return [...some(rng, GOODS, paid), ...some(rng, [...SKY, HUG], 5 - paid)];
  }
  if (tier === 2) {
    // At least one service to pay for and one thing to hold that is free, so "can I hold it?" does not work.
    const paid = ri(rng, 2, 4);
    const free = 6 - paid;
    const service = some(rng, SERVICES, 1);
    const find = some(rng, FINDS, 1);
    const morePaid = some(rng, [...GOODS, ...SERVICES].filter((c) => c !== service[0]), paid - 1);
    const moreFree = some(rng, [...FINDS, ...KIND, ...SKY].filter((c) => c !== find[0]), free - 1);
    return [...service, ...morePaid, ...find, ...moreFree];
  }
  const pairs = some(rng, PAIRS, 2).flat();
  const paid = ri(rng, 0, 2);
  return [...pairs, ...some(rng, SERVICES, paid), ...some(rng, [...KIND, ...SKY], 2 - paid)];
}

export function coinFree(rng: Rng, l: Level): Ask {
  const cards = shuffle(rng, cardsFor(rng, l.tier));
  const key = (pays: boolean[]): string => pays.map((p) => (p ? "pay" : "free")).join(",");
  const right = cards.map((c) => c.paid);
  const correctId = key(right);
  const label = (pays: boolean[]): string => pays.map((p) => (p ? "§cf.basket" : "§cf.grass")).join(" + ");
  const options = [{ id: correctId, label: label(right) }];
  const misconception: Record<string, string> = {};
  for (let mask = 0; mask < 1 << cards.length; mask++) {
    const pays = cards.map((_, i) => (mask & (1 << i)) !== 0);
    const id = key(pays);
    if (id === correctId) continue;
    options.push({ id, label: label(pays) });
    const missed = pays.some((p, i) => !p && right[i]);
    const extra = pays.some((p, i) => p && !right[i]);
    misconception[id] = missed && extra ? "swapped" : missed ? "missed-pay" : "paid-free";
  }
  const things: CoinFreeThing[] = cards.map((c) => ({ id: c.id, emoji: c.emoji, name: c.name, ...(c.place && { place: c.place }) }));
  return {
    game: "coinfree",
    payload: {
      things,
      words: {
        sky: "§cf.sky",
        basket: "§cf.basket",
        grass: "§cf.grass",
        basketSay: "§cf.basketSay",
        grassSay: "§cf.grassSay",
        back: "§cf.back",
      },
    },
    correctId,
    options,
    prompt: "coinFree",
    vars: { tier: l.tier },
    title: "mon.coinFree",
    misconception,
  };
}
