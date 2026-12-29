import { pick, ri, byTier, type Ask, type Level } from "./common.js";
import type { Rng } from "@learncoreskills/activity-kit";

// Cube Scales (Metrovia harbour): an object sits on one pan of a balance. The child puts identical cubes on the other
// pan until the two are level, then says how many cubes the object weighs.
// Tier 1: the cube pan starts empty; 2 to 5 cubes.
// Tier 2: cubes are already there, too many or too few; 3 to 8, and a heavy thing is drawn small.
// Tier 3: cubes also sit beside the object, so the cube pan shows more than the object weighs.

export const CUBE_PAN_MAX = 10;
export const CUBE_SAY_MAX = 9;
export const CUBE_THINGS = { apple: "🍎", fish: "🐟", shell: "🐚", lemon: "🍋", crab: "🦀", coconut: "🥥", bell: "🔔", pear: "🍐" } as const;

export interface CubeBalanceThing {
  id: string;
  emoji: string;
  name: string;
  size: "small" | "mid" | "big";
}

/** What is wrong with `pan` cubes and the number `said`, or null when both are right. */
export function cubeSlip(pan: number, said: number, weight: number, beside: number): "light" | "heavy" | "side" | "count" | null {
  if (pan < weight + beside) return "light";
  if (pan > weight + beside) return "heavy";
  if (said === weight) return null;
  return beside > 0 && said === weight + beside ? "side" : "count";
}

export function cubeBalance(rng: Rng, l: Level): Ask {
  const tier = byTier(l.tier, 1, 2, 3);
  const id = pick(rng, Object.keys(CUBE_THINGS) as (keyof typeof CUBE_THINGS)[]);
  const weight = tier === 1 ? ri(rng, 2, 5) : tier === 2 ? ri(rng, 3, 8) : ri(rng, 2, 6);
  const beside = tier === 3 ? ri(rng, 1, 3) : 0;
  // Tier 2 starts with a wrong load: one or two cubes too many, or at least two too few.
  const start = tier !== 2 ? 0 : pick(rng, [false, true]) ? weight + ri(rng, 1, 2) : ri(rng, 1, weight - 2);
  const thing: CubeBalanceThing = {
    id,
    emoji: CUBE_THINGS[id],
    name: `§cb.t.${id}`,
    size: tier === 1 ? "mid" : weight <= 4 ? "big" : "small",
  };

  const options: Ask["options"] = [];
  const misconception: Record<string, string> = {};
  for (let pan = 0; pan <= CUBE_PAN_MAX; pan++) {
    for (let said = 1; said <= CUBE_SAY_MAX; said++) {
      const key = `p${String(pan)}s${String(said)}`;
      options.push({ id: key, label: `§cb.onpan ${String(pan)} · §cb.said ${String(said)}` });
      const slip = cubeSlip(pan, said, weight, beside);
      if (slip !== null) misconception[key] = slip;
    }
  }

  const words = ["scale", "add", "remove", "number", "answer", "cubes", "onpan", "beside", "down", "up", "same"];
  return {
    game: "cubebalance",
    payload: {
      thing,
      weight,
      beside,
      start,
      words: Object.fromEntries(words.map((k) => [k, `§cb.${k}`])),
    },
    correctId: `p${String(weight + beside)}s${String(weight)}`,
    options,
    prompt: `cubebalance.${tier === 1 ? "add" : tier === 2 ? "fix" : "beside"}`,
    vars: { $thing: `cb.t.${id}` },
    title: "mea.cubebalance",
    misconception,
  };
}
