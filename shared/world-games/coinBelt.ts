import { shuffle, type Rng } from "@learncoreskills/activity-kit";

import { byTier, pick, type Ask, type Level } from "./common.js";

// Coin Snap (G1 name coins and notes, Mintopia): money rides past on a belt, a voice names one, the child snaps it.
// Tier 1: four pieces with four different numbers, one name. Tier 2: a coin and a note with the same number are both on
// the belt, two names in order. Tier 3: two such pairs, six pieces, three names in order.
// Answer: the ids of the pieces snapped, in order, `.`-joined.

export interface BeltMoney {
  id: string;
  kind: "coin" | "note";
  value: number;
}

const money = (kind: BeltMoney["kind"], value: number): BeltMoney => ({ id: `${kind}${value}`, kind, value });

export const BELT_COINS: BeltMoney[] = [1, 2, 5, 10].map((v) => money("coin", v));
export const BELT_NOTES: BeltMoney[] = [5, 10, 20].map((v) => money("note", v));
const ALL = [...BELT_COINS, ...BELT_NOTES];

function easyBelt(rng: Rng): BeltMoney[] {
  for (;;) {
    const set = [...shuffle(rng, BELT_COINS).slice(0, 2), ...shuffle(rng, BELT_NOTES).slice(0, 2)];
    if (new Set(set.map((m) => m.value)).size === set.length) return set;
  }
}

const twins = (value: number): BeltMoney[] => [money("coin", value), money("note", value)];

function rollBelt(rng: Rng, tier: number): { belt: BeltMoney[]; calls: BeltMoney[] } {
  if (tier === 1) {
    const belt = easyBelt(rng);
    return { belt, calls: [pick(rng, belt)] };
  }
  if (tier === 2) {
    const value = pick(rng, [5, 10]);
    const pair = twins(value);
    const others = ALL.filter((m) => m.value !== value);
    for (;;) {
      const rest = shuffle(rng, others).slice(0, 3);
      // both kinds, and no second coin-and-note pair
      if (new Set(rest.map((m) => m.kind)).size < 2 || new Set(rest.map((m) => m.value)).size < rest.length) continue;
      const first = pick(rng, pair);
      const belt = [...pair, ...rest];
      return { belt, calls: [first, pick(rng, belt.filter((m) => m.id !== first.id))] };
    }
  }
  const belt = [...twins(5), ...twins(10), ...shuffle(rng, [money("coin", 1), money("coin", 2), money("note", 20)]).slice(0, 2)];
  for (;;) {
    const calls = shuffle(rng, belt).slice(0, 3);
    if (new Set(calls.map((m) => m.kind)).size === 2) return { belt, calls };
  }
}

/** Why the first wrong snap is wrong. */
function slip(snapped: BeltMoney, asked: BeltMoney, later: BeltMoney[]): string {
  if (later.some((m) => m.id === snapped.id)) return "beltOrder";
  if (snapped.value === asked.value) return "beltKind";
  return snapped.kind === asked.kind ? "beltNumber" : "beltBoth";
}

export function coinBelt(rng: Rng, l: Level): Ask {
  const tier = byTier(l.tier, 1, 2, 3);
  const rolled = rollBelt(rng, tier);
  const belt = shuffle(rng, rolled.belt);
  const { calls } = rolled;
  const correctId = calls.map((m) => m.id).join(".");

  let runs: BeltMoney[][] = [[]];
  for (let i = 0; i < calls.length; i++) runs = runs.flatMap((head) => belt.filter((m) => !head.includes(m)).map((m) => [...head, m]));
  const options: Ask["options"] = [];
  const misconception: Record<string, string> = {};
  for (const run of runs) {
    const id = run.map((m) => m.id).join(".");
    options.push({ id, label: id });
    if (id === correctId) continue;
    const at = run.findIndex((m, i) => m.id !== calls[i]!.id);
    misconception[id] = slip(run[at]!, calls[at]!, calls.slice(at + 1));
  }

  const words = ["belt", "tray", "coinPiece", "notePiece", "hear", "pause", "move", "now", "snapped", "lang"];
  return {
    game: "coinbelt",
    payload: {
      pieces: belt,
      calls: calls.map((m) => `§cb.${m.id}`),
      pace: byTier(tier, 4, 3.4, 3),
      words: Object.fromEntries(words.map((w) => [w, `§cb.${w}`])),
    },
    correctId,
    options: shuffle(rng, options),
    prompt: calls.length === 1 ? "coinBelt" : "coinBeltMany",
    vars: {},
    title: "mon.coinBelt",
    misconception,
  };
}
