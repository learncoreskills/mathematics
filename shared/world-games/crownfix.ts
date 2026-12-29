import { shuffle, type Rng } from "@learncoreskills/activity-kit";

import { ri, type Ask, type Level } from "./common.js";

// Frog Crown Fix (compare two numerals to 10, Counting Creek): pairs of frogs hold numbers and some crowns sit on the
// wrong frog. The child moves them so each crown is on the bigger number (or, on some rounds, the smaller one). Tier 1:
// 3 pairs far apart, with a number path to lean on. Tier 2: 4 close pairs, sometimes twins (same number, no crown).
// Tier 3: 4 very close pairs, and one has no crown yet. A round always has a wrong crown and a right one, so neither
// "change nothing" nor "flip them all" can win.

export const CROWN_MAX = 10;

export type Side = "a" | "b";
/** Who wears a pair's crown; "none" when nobody does. */
export type Crown = Side | "none";
export type CrownPair = { a: number; b: number; crown: Crown };
export type CrownGoal = "big" | "small";
export type CrownVerdict = "right" | "wrongway" | "twins" | "bare";

/** The frog that should wear the crown; nobody for twins. */
export function crownOwner(pair: { a: number; b: number }, goal: CrownGoal): Crown {
  if (pair.a === pair.b) return "none";
  return pair.a > pair.b === (goal === "big") ? "a" : "b";
}

/** Judges the crowns as the child left them. */
export function judgeCrowns(pairs: readonly { a: number; b: number }[], crowns: readonly Crown[], goal: CrownGoal): CrownVerdict {
  const owners = pairs.map((p) => crownOwner(p, goal));
  if (owners.some((o, i) => o !== "none" && crowns[i] !== "none" && crowns[i] !== o)) return "wrongway";
  if (owners.some((o, i) => o === "none" && crowns[i] !== "none")) return "twins";
  return owners.some((o, i) => o !== "none" && crowns[i] === "none") ? "bare" : "right";
}

// Drawn from 0..999 and folded, so that neighbouring seeds (whose first draws are close) give different rounds.
const from = (rng: Rng, lo: number, hi: number): number => lo + (ri(rng, 0, 999) % (hi - lo + 1));

type State = "right" | "wrong" | "bare" | "twin";

const GAPS = [
  [3, 10],
  [1, 3],
  [1, 2],
] as const;

export function crownFix(rng: Rng, l: Level): Ask {
  const tier = Math.min(3, Math.max(1, l.tier));
  const goal: CrownGoal = from(rng, 0, 1) === 0 ? "big" : "small";
  const [lo, hi] = GAPS[tier - 1]!;

  const either = (): State => (from(rng, 0, 1) === 0 ? "right" : "wrong");
  const maybeTwin = (): State => (from(rng, 0, 1) === 0 ? "twin" : either());
  const states: State[] = ["wrong", "right"];
  if (tier === 1) states.push(either());
  else if (tier === 2) states.push(either(), maybeTwin());
  else states.push("bare", maybeTwin());

  const used = new Set<string>();
  const pairs: CrownPair[] = shuffle(rng, states).map((state) => {
    const roll = (): [number, number] => {
      const gap = state === "twin" ? 0 : from(rng, lo, hi);
      const small = from(rng, 0, CROWN_MAX - gap);
      return [small, small + gap];
    };
    let numbers = roll();
    while (used.has(numbers.join("-"))) numbers = roll();
    used.add(numbers.join("-"));
    const [small, large] = numbers;
    const [a, b] = from(rng, 0, 1) === 0 ? [small, large] : [large, small];
    const owner = crownOwner({ a, b }, goal);
    if (state === "bare") return { a, b, crown: "none" };
    if (owner === "none") return { a, b, crown: from(rng, 0, 1) === 0 ? "a" : "b" };
    return { a, b, crown: state === "right" ? owner : owner === "a" ? "b" : "a" };
  });

  const tag = { wrongway: `${goal}way`, twins: "twins", bare: `${goal}bare` };
  const verdicts: CrownVerdict[] = ["right", "wrongway", "bare", ...(tier > 1 ? (["twins"] as const) : [])];
  return {
    game: "crownfix",
    payload: {
      pairs,
      goal,
      path: tier === 1,
      words: {
        rule: `§crownfix.rule.${goal}`,
        how: "§crownfix.how",
        pond: "§crownfix.pond",
        pair: "§crownfix.pair",
        left: "§crownfix.left",
        rightFrog: "§crownfix.rightFrog",
        crowned: "§crownfix.crowned",
        given: "§crownfix.given",
        taken: "§crownfix.taken",
        path: "§crownfix.path",
      },
    },
    correctId: "right",
    options: verdicts.map((v) => ({ id: v, label: `§crownfix.v.${v}` })),
    prompt: tier === 1 ? `crownfix.${goal}First` : `crownfix.${goal}`,
    vars: {},
    title: "ns.crownfix",
    misconception: Object.fromEntries(verdicts.flatMap((v) => (v === "right" ? [] : [[v, tag[v]]]))),
  };
}
