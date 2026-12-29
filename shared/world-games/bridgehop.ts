import { shuffle, type Rng } from "@learncoreskills/activity-kit";

import { ri, type Ask, type Level } from "./common.js";

// Bridge Hops (K, first look at bridging into 11-20): a crab sits on stone `a` of two ten-frame piers (stones 1-10 and
// 11-20) and must move `b` stones up. The child hops the crab: first to the ten stone, then the rest of the way.
// Answer: the stones the crab lands on, "10>13" (two hops), or one stone "13" (one big hop).
// Tier 1: the crab starts on 8 or 9, up to 5 stones to move, the ten stone is gold, every stone has its number.
// Tier 2: starts on 6 to 9, up to 9 stones to move, the ten stone is not marked, every stone has its number.
// Tier 3: same range, but the stones after ten are blank: the child counts the rest from ten, and a stone shows its
// number only once the crab has landed on it.

export const BRIDGE_TOP = 20;

export interface BridgeCase {
  /** Where the crab starts (6 to 9). */
  a: number;
  /** How many stones it moves in all. */
  b: number;
  /** Steps from the start to ten. */
  g: number;
  /** Steps left after ten. */
  r: number;
  /** Where it ends. */
  s: number;
}

export function bridgeCase(a: number, b: number): BridgeCase {
  const g = 10 - a;
  return { a, b, g, r: b - g, s: a + b };
}

/** The slip a wrong set of landings shows. A single stone is one big hop; two stones are the first and second hop. */
export function bridgeSlip(c: BridgeCase, hops: number[]): string | undefined {
  if (hops.length === 1) {
    return hops[0] === 10 ? "stopTen" : "straight";
  }
  const [first, second] = hops as [number, number];
  if (first === 10 && second === c.s) return undefined;
  if (first < 10) return "short";
  if (first > 10) return "past";
  if (second === 10 + c.b) return "whole";
  if (Math.abs(second - c.s) === 1) return "offOne";
  return second < c.s ? "few" : "many";
}

export function bridgeHop(rng: Rng, l: Level): Ask {
  const tier = Math.min(3, Math.max(1, l.tier));
  const a = tier === 1 ? ri(rng, 8, 9) : ri(rng, 6, 9);
  const b = ri(rng, 11 - a, tier === 1 ? 5 : 9);
  const c = bridgeCase(a, b);

  const ids: number[][] = [];
  for (let one = a + 1; one <= BRIDGE_TOP; one++) {
    ids.push([one]);
    for (let two = one + 1; two <= BRIDGE_TOP; two++) ids.push([one, two]);
  }
  const options: Ask["options"] = [];
  const misconception: Record<string, string> = {};
  let correctId = "";
  for (const hops of ids) {
    const id = hops.join(">");
    options.push({ id, label: hops.join(" → ") });
    const slip = bridgeSlip(c, hops);
    if (slip === undefined) correctId = id;
    else misconception[id] = slip;
  }

  return {
    game: "bridgehop",
    payload: {
      a,
      b,
      gold: tier === 1,
      blank: tier === 3,
      words: { pier: "§bh.pier", stone: "§bh.stone", here: "§bh.here", hop: "§bh.hop" },
    },
    correctId,
    options: shuffle(rng, options),
    prompt: `bridgehop.t${String(tier)}`,
    vars: { a, b, g: c.g, r: c.r, s: c.s },
    misconception,
  };
}
