import type { BeltMoney } from "./coinBelt.js";
import { byTier, pick, type Ask, type Level } from "./common.js";
import type { Rng } from "@learncoreskills/activity-kit";

// Coin Swap Shop (G1 coin and note values, Mintopia): a customer drops a pile of small money into the swap machine and
// the child chooses the one coin or note worth the same to come out.
// Tier 1: a pile of one kind of coin, worth 2, 5, 10 or 20. Tier 2: mixed coins, biggest first, worth 5, 10 or 20.
// Tier 3: jumbled coins with 5-notes, worth 10 or 20 (a note and more is always above 5). From tier 2 the pile holds
// only 1s, 2s and 5s, so its largest piece does not settle the answer.
// The order of each list matters: one draw picks the pile, and the first seeds land on different totals.
// Answer: the value of the piece that comes out, so a 5-coin and a 5-note are both right for a pile worth 5.

const coin = (value: number): BeltMoney => ({ id: `coin${value}`, kind: "coin", value });
const note = (value: number): BeltMoney => ({ id: `note${value}`, kind: "note", value });
const coins = (...values: number[]): BeltMoney[] => values.map(coin);
const same = (value: number, count: number): BeltMoney[] => Array.from({ length: count }, () => coin(value));

const ONE_KIND: BeltMoney[][] = [
  same(1, 10),
  same(5, 4),
  same(2, 5),
  same(10, 2),
  same(5, 2),
  same(2, 10),
  same(1, 2),
  same(1, 5),
  same(1, 2),
  same(1, 5),
];

const MIXED: BeltMoney[][] = [
  coins(5, 2, 1, 1, 1),
  coins(2, 2, 2, 2, 1, 1),
  coins(5, 5, 5, 2, 1, 1, 1),
  coins(5, 5, 2, 2, 2, 2, 1, 1),
  coins(5, 5, 5, 2, 2, 1),
  coins(2, 1, 1, 1),
  coins(5, 2, 2, 1),
  coins(2, 2, 1),
  coins(2, 2, 1),
];

const WITH_NOTES: BeltMoney[][] = [
  [coin(2), note(5), coin(1), coin(2)],
  [coin(2), note(5), coin(1), coin(5), coin(2), note(5)],
  [coin(1), note(5), coin(1), coin(5), coin(1), coin(1), note(5), coin(1)],
  [coin(1), coin(1), note(5), coin(1), coin(1), coin(1)],
  [coin(2), note(5), coin(1), coin(5), coin(2), coin(1), coin(2), coin(1), coin(1)],
  [coin(1), note(5), coin(2), coin(1), coin(1)],
];

/** The values the machine can give out. */
const OUT = [2, 5, 10, 20];

function slip(chosen: number, pile: BeltMoney[], total: number): string {
  if (chosen === pile.length) return "count";
  if (chosen === Math.max(...pile.map((m) => m.value))) return "one";
  return chosen < total ? "less" : "more";
}

export function coinSwap(rng: Rng, l: Level): Ask {
  const tier = byTier(l.tier, 1, 2, 3);
  const pile = pick(rng, byTier(l.tier, ONE_KIND, MIXED, WITH_NOTES));
  const total = pile.reduce((sum, m) => sum + m.value, 0);
  const shelf = tier === 1 ? [coin(2), coin(5), coin(10), note(20)] : [coin(2), coin(5), note(5), coin(10), note(10), note(20)];
  const words = ["pile", "shelf", "out", "empty", "coinPiece", "notePiece", "put", "back"];
  return {
    game: "coinswap",
    payload: { pile, shelf, words: Object.fromEntries(words.map((w) => [w, `§cs.${w}`])) },
    correctId: String(total),
    options: OUT.map((v) => ({ id: String(v), label: String(v) })),
    prompt: "coinSwap",
    vars: {},
    title: "mon.coinSwap",
    misconception: Object.fromEntries(OUT.filter((v) => v !== total).map((v) => [String(v), slip(v, pile, total)])),
  };
}
