import { ri, type Ask, type Level } from "./common.js";

// Crack the Crate of Ten (subtract a one-digit number across a ten, Zoomia): a chicks wait in crates of ten plus some
// loose ones; the truck takes b. The loose ones leave first, then one crate is opened and gives the rest.
// Tier 1: every chick is drawn. Tier 2: the open crate is dark, so the child works out its part from 10.
// Tier 3: no chicks to move; the child writes both parts and what stays.

export type CrateMode = "see" | "dark" | "numbers";

export type CrateVerdict = "right" | "early" | "whole" | "first" | "short" | "again" | "split" | "tenkept" | "digits" | "tenoff" | "count";

/** What the child did: how many left loose, how many left the crate, whether the crate gave one too soon, what stays. */
export interface CrateEntry {
  first: number;
  second: number;
  early: boolean;
  left: number;
}

export function judgeCrate({ a, b }: { a: number; b: number }, { first, second, early, left }: CrateEntry): CrateVerdict {
  const ones = a % 10;
  if (early) return "early";
  if (first !== ones) return first === b ? "whole" : "first";
  if (second !== b - ones) {
    if (second === 0) return "short";
    return second === b ? "again" : "split";
  }
  if (left === a - b) return "right";
  if (left === a - b + 10) return "tenkept";
  // Taking the small ones digit from the big one: 52 - 7 answered 55.
  if (left === a - ones + (b - ones)) return "digits";
  return left === a - b - 10 ? "tenoff" : "count";
}

export function crateCrack(rng: Parameters<typeof ri>[0], l: Level): Ask {
  const tier = Math.min(3, Math.max(1, l.tier));
  const mode: CrateMode = tier === 1 ? "see" : tier === 2 ? "dark" : "numbers";
  const tens = tier === 1 ? ri(rng, 2, 4) : ri(rng, tier === 2 ? 3 : 4, 9);
  const ones = tier === 1 ? ri(rng, 1, 4) : ri(rng, 2, tier === 2 ? 7 : 8);
  const a = tens * 10 + ones;
  const b = ri(rng, ones + 1, 9);
  const slips: CrateVerdict[] = [mode === "numbers" ? "whole" : "early", "first", "short", "again", "split", "tenkept", "digits", "tenoff", "count"];
  const words = ["pen", "loose", "crate", "open", "openCrate", "inside", "dark", "truck", "back", "more", "less", "first", "second", "left", "empty", "digit", "erase", "keys", "slots"];
  return {
    game: "cratecrack",
    payload: { a, b, mode, words: Object.fromEntries(words.map((w) => [w, `§crate.${w}`])) },
    correctId: "right",
    options: ["right", ...slips].map((id) => ({ id, label: `§crate.slip.${id}` })),
    prompt: mode === "see" ? "cratecrack" : mode === "dark" ? "cratecrackDark" : "cratecrackNumbers",
    vars: { a, b },
    title: "fl.cratecrack",
    misconception: Object.fromEntries(slips.map((id) => [id, id])),
  };
}
