import { pick, ri, byTier, type Ask, type Level } from "./common.js";
import { shuffle, type Rng } from "@learncoreskills/activity-kit";

// Harbour Weigh-Off (Metrovia): each object already sits level with its own stack of identical cubes. The child counts
// each stack onto a tag, then shows what the cube counts say about the objects.
// Tier 1: two objects, 2 to 6 cubes in rows of five, at least two apart; which side of the big scale goes down?
// Tier 2: loose stacks, 2 to 8 cubes, one apart or the same; object sizes say nothing about mass.
// Tier 3: three objects, 2 to 9 cubes, all different; order them from heaviest to lightest.

export const WEIGH_TAG_MAX = 9;
export const WEIGH_THINGS = { apple: "🍎", fish: "🐟", shell: "🐚", lemon: "🍋", crab: "🦀", coconut: "🥥", bell: "🔔", pear: "🍐" } as const;

export interface WeighOffThing {
  id: string;
  emoji: string;
  name: string;
  size: "small" | "mid" | "big";
  /** The object's mass in cubes. */
  weight: number;
  /** Cubes in each of the five columns of its cube pan. */
  columns: number[];
}

const rows = (n: number): number[] => Array.from({ length: 5 }, (_, i) => (i < n ? (i < n - 5 ? 2 : 1) : 0));

function loose(rng: Rng, n: number): number[] {
  const columns = [0, 0, 0, 0, 0];
  for (let i = 0; i < n; i++) {
    const open = [0, 1, 2, 3, 4].filter((c) => columns[c]! < 3);
    const c = pick(rng, open);
    columns[c] = columns[c]! + 1;
  }
  return columns;
}

/** Positions of the things, heaviest first, written as digits (`201`). */
export const heaviestFirst = (weights: number[]): string =>
  weights
    .map((_, i) => i)
    .sort((a, b) => weights[b]! - weights[a]!)
    .join("");

function weightsFor(rng: Rng, tier: number): number[] {
  if (tier === 1) {
    const low = ri(rng, 2, 4);
    return shuffle(rng, [low, ri(rng, low + 2, 6)]);
  }
  if (tier === 2) {
    const low = ri(rng, 2, 7);
    return shuffle(rng, [low, ri(rng, 0, 3) === 0 ? low : low + 1]);
  }
  return shuffle(rng, [2, 3, 4, 5, 6, 7, 8, 9]).slice(0, 3);
}

export function weighOff(rng: Rng, l: Level): Ask {
  const tier = byTier(l.tier, 1, 2, 3);
  const weights = weightsFor(rng, tier);
  const ids = shuffle(rng, Object.keys(WEIGH_THINGS) as (keyof typeof WEIGH_THINGS)[]).slice(0, weights.length);
  const things: WeighOffThing[] = ids.map((id, i) => ({
    id,
    emoji: WEIGH_THINGS[id],
    name: `§wo.t.${id}`,
    size: tier === 1 ? "mid" : pick(rng, ["small", "mid", "big"] as const),
    weight: weights[i]!,
    columns: tier === 1 ? rows(weights[i]!) : loose(rng, weights[i]!),
  }));

  const three = things.length === 3;
  const verdicts = three ? ["012", "021", "102", "120", "201", "210"] : ["L", "R", "E"];
  const [a, b] = [weights[0]!, weights[1]!];
  const right = three ? heaviestFirst(weights) : a > b ? "L" : a < b ? "R" : "E";
  const reversed = [...right].reverse().join("");
  const slip = (v: string): string => {
    if (three) return v === reversed ? "reverse" : "order";
    return right === "E" ? "same" : v === "E" ? "level" : "swap";
  };

  const options: Ask["options"] = [];
  const misconception: Record<string, string> = {};
  for (const tags of ["ok", "off"]) {
    for (const v of verdicts) {
      const id = `${tags}-${v}`;
      const said = three ? [...v].map((c) => String(Number(c) + 1)).join(" › ") : `§wo.v.${v}`;
      options.push({ id, label: `§wo.tags.${tags} · ${said}` });
      if (tags === "off") misconception[id] = "count";
      else if (v !== right) misconception[id] = slip(v);
    }
  }

  const words = ["scale", "stacks", "tag", "add", "remove", "down", "level", "choose", "order", "big"];
  return {
    game: "weighoff",
    payload: { things, words: Object.fromEntries(words.map((k) => [k, `§wo.${k}`])) },
    correctId: `ok-${right}`,
    options,
    prompt: `weighoff.${three ? "three" : "two"}`,
    vars: {},
    title: "mea.weighoff",
    misconception,
  };
}
