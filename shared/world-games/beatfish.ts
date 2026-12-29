import { shuffle, type Rng } from "@learncoreskills/activity-kit";

import { ri, type Ask, type Level } from "./common.js";

// Beat the Number (compare two numerals to 10, Counting Creek): fish with numbers swim in the creek and the child picks
// every one that is bigger than the otter's. Tier 1: 5 fish, none closer than 2 to the otter, with a number path to
// lean on. Tier 2: 6 fish with the otter's own number and both its neighbours. Tier 3: two numbers to beat (otter and
// beaver), so the child first works out which of the two matters. How many fish to pick changes from round to round.

export const FISH_MAX = 10;

export type FishVerdict = "right" | "smaller" | "one" | "same" | "missed";

/** Judges the fish the child picked against the number or numbers to beat. */
export function judgeFish(rivals: readonly number[], fish: readonly number[], picked: readonly number[]): FishVerdict {
  const top = Math.max(...rivals);
  const low = Math.min(...rivals);
  if (picked.some((n) => n < top && n <= low)) return "smaller";
  if (picked.some((n) => n < top)) return "one";
  if (picked.includes(top)) return "same";
  return fish.some((n) => n > top && !picked.includes(n)) ? "missed" : "right";
}

// Drawn from 0..999 and folded, so that neighbouring seeds (whose first draws are close) give different rounds.
const from = (rng: Rng, lo: number, hi: number): number => lo + (ri(rng, 0, 999) % (hi - lo + 1));
const span = (lo: number, hi: number): number[] => Array.from({ length: Math.max(0, hi - lo + 1) }, (_, i) => lo + i);
const some = (rng: Rng, pool: number[], count: number): number[] => shuffle(rng, pool).slice(0, count);

function school(rng: Rng, tier: number): { rivals: number[]; fish: number[] } {
  if (tier === 1) {
    const t = from(rng, 3, 7);
    const small = span(0, t - 2);
    const big = span(t + 2, FISH_MAX);
    const k = from(rng, Math.max(2, 5 - small.length), Math.min(3, big.length));
    return { rivals: [t], fish: [...some(rng, big, k), ...some(rng, small, 5 - k)] };
  }
  if (tier === 2) {
    const t = from(rng, 2, 8);
    const k = from(rng, Math.max(2, 5 - t), Math.min(3, FISH_MAX - t));
    return { rivals: [t], fish: [t, t + 1, t - 1, ...some(rng, span(t + 2, FISH_MAX), k - 1), ...some(rng, span(0, t - 2), 4 - k)] };
  }
  const top = from(rng, 3, 8);
  const low = from(rng, 1, top - 2);
  const k = from(rng, 2, Math.min(3, FISH_MAX - top));
  const between = some(rng, span(low + 1, top - 1), 1)[0]!;
  const under = some(rng, span(0, low), 1)[0]!;
  const rest = some(rng, span(0, top - 1).filter((n) => n !== between && n !== under), 3 - k);
  const big = [top + 1, ...some(rng, span(top + 2, FISH_MAX), k - 1)];
  return { rivals: shuffle(rng, [low, top]), fish: [top, between, under, ...rest, ...big] };
}

export function beatFish(rng: Rng, l: Level): Ask {
  const tier = Math.min(3, Math.max(1, l.tier));
  const { rivals, fish } = school(rng, tier);
  const verdicts: FishVerdict[] = ["right", "smaller", "missed", ...(tier > 1 ? (["same"] as const) : []), ...(tier === 3 ? (["one"] as const) : [])];
  const two = rivals.length > 1;
  return {
    game: "beatfish",
    payload: {
      rivals,
      fish: shuffle(rng, fish),
      path: tier === 1,
      words: {
        rule: two ? "§beatfish.rule.two" : "§beatfish.rule.one",
        how: "§beatfish.how",
        otter: "§beatfish.otter",
        beaver: "§beatfish.beaver",
        creek: "§beatfish.creek",
        fish: "§beatfish.fish",
        picked: "§beatfish.picked",
        added: "§beatfish.added",
        removed: "§beatfish.removed",
        path: "§beatfish.path",
      },
    },
    correctId: "right",
    options: verdicts.map((v) => ({ id: v, label: `§beatfish.v.${v}` })),
    prompt: two ? "beatfish.two" : "beatfish.one",
    vars: two ? { a: rivals[0]!, b: rivals[1]! } : { n: rivals[0]! },
    title: "ns.beatfish",
    misconception: Object.fromEntries(verdicts.filter((v) => v !== "right").map((v) => [v, v])),
  };
}
