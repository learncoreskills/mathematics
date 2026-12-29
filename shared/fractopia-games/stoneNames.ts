import { randInt, shuffle, type Rng } from "@learncoreskills/activity-kit";

import type { Ask } from "./families.js";

/** How the half is written in this question: counting in quarters, both names are true. */
export type HalfName = "1/2" | "2/4";

export interface StoneNamesPayload {
  /** The name of the first stone, in quarters. */
  start: number;
  /** The size of each hop, in quarters: 1 (a quarter) or 2 (a half). */
  hops: number[];
  /** For each landing, the three names to choose from, in quarters. */
  choices: number[][];
  half: HalfName;
  /** Tier 1 keeps every name on its stone; later only the stone just left keeps its name. */
  keep: "all" | "last";
  /** Tier 1: a small picture says how many pieces make 1. */
  key: boolean;
}

export const HOPS = 5;

/** `5` quarters reads `1 1/4`. */
export function stoneName(quarters: number, half: HalfName): string {
  const whole = Math.floor(quarters / 4);
  const rest = quarters % 4;
  const part = rest === 0 ? "" : rest === 2 ? half : `${rest}/4`;
  return [whole > 0 || part === "" ? String(whole) : "", part].filter((s) => s !== "").join(" ");
}

type Slip = "far" | "shorter" | "longer" | "whole";

/**
 * The three names of one landing: the right one, the name after a hop of the other size (a half hop counted as a
 * quarter lands between the stone just left and the right name, so "the next bigger name" is not enough), and a slip
 * on the whole number or one hop too far. The name of the stone just left is never offered.
 */
function threeNames(rng: Rng, value: number, hop: number, mixed: boolean): { values: number[]; slips: Map<number, Slip> } {
  const slips = new Map<number, Slip>();
  const before = value - hop;
  const other = before + (3 - hop);
  slips.set(other, hop === 2 ? "shorter" : mixed ? "longer" : "far");
  const rest: [number, Slip][] = ([[value + hop, "far"], [value + 4, "whole"], [value - 4, "whole"]] as [number, Slip][]).filter(
    ([v]) => v > 0 && v !== before && v !== value && !slips.has(v),
  );
  const [third, slip] = rest[randInt(rng, 0, rest.length - 1)]!;
  slips.set(third, slip);
  return { values: shuffle(rng, [value, other, third]), slips };
}

/** Where the frog may set off, in quarters: enough different paths that a child cannot recite one from memory. */
const STARTS: Record<1 | 2 | 3, number[]> = {
  1: [0, 2, 4, 6, 8, 10, 12, 14, 16, 18, 20],
  2: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11],
  3: [0, 1, 2, 3, 4, 5, 6, 7],
};

/**
 * Name the Stone: a frog hops along stepping stones and the child names each landing. Tier 1 counts in halves, from a
 * whole or a half, with every name left on its stone. Tier 2 counts in steady quarters and only the stone just left
 * keeps its name. Tier 3 mixes short (1/4) and long (1/2) hops. Answer: the five names in quarters, `-`-joined.
 */
export function stoneNames(rng: Rng, tier: number): Ask {
  const level = Math.min(3, Math.max(1, tier)) as 1 | 2 | 3;
  const mixed = level === 3;
  // Tier 1 hops halves, tier 2 quarters; tier 3 has two of each and a fifth hop of either size.
  const step = level === 1 ? 2 : level === 2 ? 1 : randInt(rng, 1, 2);
  const hops = mixed ? shuffle(rng, [1, 1, 2, 2, step]) : Array<number>(HOPS).fill(step);
  const starts = STARTS[level];
  const start = starts[randInt(rng, 0, starts.length - 1)]!;
  const half: HalfName = level === 2 && randInt(rng, 0, 1) === 1 ? "2/4" : "1/2";

  let at = start;
  const landings = hops.map((hop) => {
    at += hop;
    return { value: at, ...threeNames(rng, at, hop, mixed) };
  });
  const correctId = landings.map((l) => l.value).join("-");

  let runs: number[][] = [[]];
  for (const l of landings) runs = runs.flatMap((run) => l.values.map((v) => [...run, v]));
  const options: Ask["options"] = [];
  const misconception: Record<string, string> = {};
  for (const run of runs) {
    const id = run.join("-");
    options.push({ id, label: run.map((v) => stoneName(v, half)).join(", ") });
    const first = run.findIndex((v, i) => v !== landings[i]!.value);
    if (first >= 0) misconception[id] = landings[first]!.slips.get(run[first]!)!;
  }

  const payload: StoneNamesPayload = { start, hops, choices: landings.map((l) => l.values), half, keep: level === 1 ? "all" : "last", key: level === 1 };
  const prompt = mixed ? "stoneNamesMixed" : step === 1 ? "stoneNamesQuarter" : "stoneNamesHalf";
  return { game: "stone-names", payload: { ...payload }, correctId, options, prompt, vars: {}, misconception };
}
