import { shuffle, type Rng } from "@learncoreskills/activity-kit";

import type { BeltMoney } from "./coinBelt.js";
import { byTier, pick, type Ask, type Level } from "./common.js";

// Coin Value Shelves (G1 coin and note values, Mintopia): trays of money wait in the market and the child puts each one
// on the shelf of the value it is worth. A tray holds one coin or note, or a handful that has to be added up, so
// different money with the same worth ends up side by side (five 1-coins next to one 5-coin).
// Tier 1: shelves 2, 5, 10; four trays of coins, one of them a single coin.
// Tier 2: shelves 5, 10, 20; five trays with coins and notes, a single coin and a single note among them.
// Tier 3: shelves 2, 5, 10, 20; six jumbled trays, only one of them a single piece.
// Answer: `tray=s<value>` for every tray, in tray order, comma-joined.

export interface CoinTray {
  id: string;
  money: BeltMoney[];
}

const coin = (value: number): BeltMoney => ({ id: `coin${value}`, kind: "coin", value });
const note = (value: number): BeltMoney => ({ id: `note${value}`, kind: "note", value });
const coins = (...values: number[]): BeltMoney[] => values.map(coin);

/** Handfuls (two pieces or more) by what they are worth, biggest piece first. */
const HANDFULS: Record<number, BeltMoney[][]> = {
  2: [coins(1, 1)],
  5: [coins(1, 1, 1, 1, 1), coins(2, 2, 1), coins(2, 1, 1, 1)],
  10: [coins(5, 5), coins(2, 2, 2, 2, 2), coins(5, 2, 2, 1), coins(5, 1, 1, 1, 1, 1), coins(5, 2, 1, 1, 1), [note(5), coin(5)], [note(5), coin(2), coin(2), coin(1)]],
  20: [
    coins(10, 10),
    coins(5, 5, 5, 5),
    coins(10, 5, 5),
    coins(10, 5, 2, 2, 1),
    [note(10), coin(10)],
    [note(10), coin(5), coin(5)],
    [note(10), note(5), coin(5)],
    [note(5), note(5), coin(10)],
    [coin(10), note(5), coin(2), coin(2), coin(1)],
  ],
};

const SINGLES: Record<number, BeltMoney[]> = {
  2: [coin(2)],
  5: [coin(5), note(5)],
  10: [coin(10), note(10)],
  20: [note(20)],
};

interface Plan {
  shelves: number[];
  trays: number;
  singles: number;
}

const total = (money: BeltMoney[]): number => money.reduce((sum, m) => sum + m.value, 0);
const hasNote = (money: BeltMoney[]): boolean => money.some((m) => m.kind === "note");

function deal(rng: Rng, tier: number, plan: Plan): BeltMoney[][] {
  const { shelves, trays, singles } = plan;
  // Every shelf gets at least one tray; the extra trays land anywhere, so the shelves do not fill evenly.
  const values = shuffle(rng, [...shelves, ...Array.from({ length: trays - shelves.length }, () => pick(rng, shelves))]);
  return values.map((value, at) => {
    const coinsOnly = (money: BeltMoney[]): boolean => tier > 1 || !hasNote(money);
    if (at < singles) return [pick(rng, SINGLES[value]!.filter((m) => coinsOnly([m])))];
    const money = pick(rng, HANDFULS[value]!.filter(coinsOnly));
    return tier >= 3 ? shuffle(rng, money) : money;
  });
}

function fair(tier: number, plan: Plan, dealt: BeltMoney[][]): boolean {
  const keys = dealt.map((money) => money.map((m) => m.id).sort().join("+"));
  if (new Set(keys).size !== keys.length) return false;
  // Counting the pieces must not work: at least two handfuls hold something bigger than a 1.
  if (dealt.filter((money) => money.length > 1 && money.some((m) => m.value > 1)).length < 2) return false;
  if (tier === 1) return true;
  if (!dealt.some((money) => money.length > 1 && hasNote(money))) return false;
  const single = dealt.slice(0, plan.singles).map((money) => money[0]!.kind);
  return tier > 2 || (single.includes("coin") && single.includes("note"));
}

export function coinShelf(rng: Rng, l: Level): Ask {
  const tier = byTier(l.tier, 1, 2, 3);
  const plan: Plan = byTier(l.tier, { shelves: [2, 5, 10], trays: 4, singles: 1 }, { shelves: [5, 10, 20], trays: 5, singles: 2 }, { shelves: [2, 5, 10, 20], trays: 6, singles: 1 });
  let dealt = deal(rng, tier, plan);
  while (!fair(tier, plan, dealt)) dealt = deal(rng, tier, plan);
  const items: CoinTray[] = shuffle(rng, dealt).map((money, at) => ({ id: `t${at + 1}`, money }));

  const worth = items.map((i) => total(i.money));
  const answerOf = (values: number[]): string => items.map((i, at) => `${i.id}=s${values[at]}`).join(",");
  const correct = answerOf(worth);
  const misconception: Record<string, string> = {};
  const tag = (values: number[], slip: string): void => {
    const answer = answerOf(values);
    if (answer !== correct) misconception[answer] ??= slip;
  };
  const shelfOr = (value: number, fallback: number): number => (plan.shelves.includes(value) ? value : fallback);
  const count = items.map((i) => i.money.length);
  const biggest = items.map((i) => Math.max(...i.money.map((m) => m.value)));
  // Every tray at once by the same slip, then one tray on a wrong shelf.
  tag(worth.map((v, at) => shelfOr(count[at]!, v)), "count");
  tag(worth.map((v, at) => shelfOr(biggest[at]!, v)), "biggest");
  items.forEach((_, at) => {
    for (const shelf of plan.shelves) {
      const value = worth[at]!;
      if (shelf === value) continue;
      const slip = shelf === count[at] ? "count" : shelf === biggest[at] ? "biggest" : shelf < value ? "low" : "high";
      tag(worth.map((v, i) => (i === at ? shelf : v)), slip);
    }
  });

  const words = ["trays", "tray", "shelf", "coinPiece", "notePiece", "put", "back"];
  return {
    game: "coinshelf",
    payload: { items, shelves: plan.shelves, words: Object.fromEntries(words.map((w) => [w, `§vs.${w}`])) },
    correctId: correct,
    options: [correct, ...Object.keys(misconception)].map((v) => ({ id: v, label: v })),
    prompt: "coinShelf",
    vars: {},
    title: "mon.coinShelf",
    misconception,
  };
}
