import type { Rng } from "@learncoreskills/activity-kit";

import { pick, ri, type Ask, type Level } from "./common.js";

// Odd Critter Out (Sorting Square, Chartlands K): a row of little survey critters, all but one of them alike in ONE
// way (colour, size or spots). The child finds the way they match and taps the critter that does not.
// Tier 1: only the colour changes, and the words name it. Tier 2: colour and size change and the child must find which
// way three of the four match. Tier 3: five critters and three ways (colour, size, spots): four match in one way only.
// Exactly one way has "all but one the same", so exactly one critter is the odd one out.

export type CritterTrait = "colour" | "size" | "spots";

const VALUES: Record<CritterTrait, string[]> = {
  colour: ["red", "blue", "green", "yellow"],
  size: ["big", "small"],
  spots: ["plain", "spots"],
};

export interface CritterPiece {
  id: string;
  colour: string;
  size: string;
  spots: boolean;
  /** The critter's accessible name: its place in the row and the ways it can differ (a strings token text). */
  name: string;
}

/** True when all but one entry share a value, so one entry stands out in this way. */
export function hasOdd(col: readonly string[]): boolean {
  const counts = new Map<string, number>();
  for (const v of col) counts.set(v, (counts.get(v) ?? 0) + 1);
  return counts.size === 2 && Math.max(...counts.values()) === col.length - 1;
}

/** A column of values in which no entry stands out and the values are not all the same. */
function mixed(rng: Rng, values: string[], n: number): string[] {
  for (let k = 0; k < 80; k++) {
    const col = Array.from({ length: n }, () => pick(rng, values));
    if (!hasOdd(col) && new Set(col).size > 1) return col;
  }
  return Array.from({ length: n }, (_, i) => values[i % 2]!);
}

export function critterRow(rng: Rng, l: Level): Ask {
  const n = l.tier >= 3 ? 5 : 4;
  const traits: CritterTrait[] = l.tier <= 1 ? ["colour"] : l.tier === 2 ? ["colour", "size"] : ["colour", "size", "spots"];
  const rule = pick(rng, traits);
  const shared = pick(rng, VALUES[rule]);
  const other = pick(rng, VALUES[rule].filter((v) => v !== shared));
  const oddAt = ri(rng, 0, n - 1);

  const cols: Record<CritterTrait, string[]> = {
    colour: Array.from({ length: n }, () => "red"),
    size: Array.from({ length: n }, () => "big"),
    spots: Array.from({ length: n }, () => "plain"),
  };
  for (const t of traits) {
    cols[t] = t === rule ? Array.from({ length: n }, (_, i) => (i === oddAt ? other : shared)) : mixed(rng, VALUES[t], n);
  }

  const critters: CritterPiece[] = Array.from({ length: n }, (_, i) => {
    const words = traits.map((t) => `§ct.s.${cols[t][i]}`).join(", ");
    return { id: `c${i}`, colour: cols.colour[i]!, size: cols.size[i]!, spots: cols.spots[i] === "spots", name: `§ct.n ${i + 1} (${words})` };
  });

  // A wrong critter either matches the others in the shared way, or it stands out in some other way that is not the rule.
  const misconception: Record<string, string> = {};
  critters.forEach((c, i) => {
    if (i === oddAt) return;
    const alone = traits.some((t) => t !== rule && cols[t].filter((v) => v === cols[t][i]).length === 1);
    misconception[c.id] = alone ? "stands-out" : "matches";
  });

  return {
    game: "critters",
    payload: { critters, words: { row: "§ct.row" } },
    correctId: `c${oddAt}`,
    options: critters.map((c) => ({ id: c.id, label: c.name })),
    prompt: l.tier <= 1 ? "critterColour" : l.tier === 2 ? "critterOdd4" : "critterOdd5",
    vars: { n: n - 1, $trait: `ct.t.${rule}`, $value: `ct.p.${shared}`, $one: `ct.s.${shared}` },
    title: "dat.critter",
    misconception,
  };
}
