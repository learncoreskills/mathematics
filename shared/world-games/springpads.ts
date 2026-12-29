import { shuffle, type Rng } from "@learncoreskills/activity-kit";

import { byTier, pick, ri, type Ask, type Level } from "./common.js";

// Spring Pad Sort (compare two weights, Metrovia K): a brick rests on one spring pad and harbour loads are dropped
// one by one on the other. The heavier the thing, the lower its pad stops. The child sends each load to a crate.
// Tier 1: three loads of one size, big weight gaps, a painted line at the brick's height. Tier 2: four loads, no line,
// small gaps, and the size of a load misleads. Tier 3: a third crate for loads that weigh the same as the brick.

export type SpringKind = "box" | "sack" | "barrel" | "chest";
export type SpringBin = "lighter" | "same" | "heavier";

export interface SpringLoad {
  id: SpringKind;
  name: string;
  size: 1 | 2 | 3;
  weight: number;
}

const KINDS: SpringKind[] = ["box", "sack", "barrel", "chest"];

export const springBin = (weight: number, brick: number): SpringBin => (weight > brick ? "heavier" : weight < brick ? "lighter" : "same");

/** A load whose size points the wrong way: big but lighter than the brick, or small but heavier. */
const misleads = (size: number, bin: SpringBin): boolean => (size === 3 && bin === "lighter") || (size === 1 && bin === "heavier");

/** Every way of sending `n` loads to the crates. */
function assignments(bins: SpringBin[], n: number): SpringBin[][] {
  return n === 0 ? [[]] : assignments(bins, n - 1).flatMap((head) => bins.map((b) => [...head, b]));
}

function loadsFor(rng: Rng, tier: number, brick: number): SpringLoad[] {
  const kinds = shuffle(rng, KINDS).slice(0, byTier(tier, 3, 4, 4));
  const bins: SpringBin[] = tier >= 3 ? ["lighter", "same", "heavier"] : ["lighter", "heavier"];
  for (;;) {
    const loads = kinds.map((id): SpringLoad => {
      const bin = pick(rng, bins);
      // Tier 1 weights sit two steps from the brick; later tiers come as close as one step.
      const gap = tier <= 1 ? 2 : ri(rng, 1, tier === 2 ? Math.min(2, bin === "heavier" ? 5 - brick : brick - 1) : 1);
      const weight = bin === "same" ? brick : bin === "heavier" ? brick + gap : brick - gap;
      const size = tier <= 1 ? 2 : (ri(rng, 1, 3) as 1 | 2 | 3);
      return { id, name: `§spring.${id}`, size, weight };
    });
    const got = loads.map((x) => springBin(x.weight, brick));
    if (new Set(got).size < 2) continue;
    if (tier === 2 && !loads.some((x) => Math.abs(x.weight - brick) === 1)) continue;
    if (tier >= 2 && !loads.some((x, i) => misleads(x.size, got[i]!))) continue;
    if (tier >= 3 && !got.includes("same")) continue;
    return loads;
  }
}

export function springPads(rng: Rng, l: Level): Ask {
  const brick = l.tier <= 1 ? 3 : ri(rng, 2, 4);
  const loads = loadsFor(rng, l.tier, brick);
  const bins: SpringBin[] = l.tier >= 3 ? ["lighter", "same", "heavier"] : ["lighter", "heavier"];
  const truth = loads.map((x) => springBin(x.weight, brick));
  const id = (got: SpringBin[]): string => loads.map((x, i) => `${x.id}=${got[i]!}`).join(",");
  const label = (got: SpringBin[]): string => loads.map((x, i) => `${x.name}: §spring.${got[i]!}`).join(", ");
  const correctId = id(truth);
  const bySize = [2, 3].map((big) => id(loads.map((x) => (x.size >= big ? "heavier" : "lighter"))));
  const swapped = id(truth.map((b) => (b === "heavier" ? "lighter" : b === "lighter" ? "heavier" : "same")));
  const options = [{ id: correctId, label: label(truth) }];
  const misconception: Record<string, string> = {};
  for (const got of assignments(bins, loads.length)) {
    const key = id(got);
    if (key === correctId) continue;
    options.push({ id: key, label: label(got) });
    const onlySame = got.every((b, i) => b === truth[i] || b === "same" || truth[i] === "same");
    misconception[key] = key === swapped ? "swapped" : l.tier >= 2 && bySize.includes(key) ? "by-size" : onlySame && l.tier >= 3 ? "level" : "compare";
  }
  return {
    game: "springpads",
    payload: {
      loads,
      brick,
      line: l.tier <= 1,
      bins: bins.map((b) => ({ id: b, label: `§spring.${b}` })),
      words: {
        pads: "§spring.pads",
        crates: "§spring.crates",
        drop: "§spring.drop",
        lower: "§spring.lower",
        higher: "§spring.higher",
        level: "§spring.level",
      },
    },
    correctId,
    options,
    prompt: l.tier >= 3 ? "springpadsSame" : "springpads",
    vars: {},
    title: "mea.springpads",
    misconception,
  };
}
