import type { Rng } from "@learncoreskills/activity-kit";

import { byTier, ri, type Ask, type Level } from "./common.js";

// The Marble Bag (counting back, Counting Creek): a bag starts with a shown number of marbles. Each tap on the bag makes
// one marble jump out into the creek, where it is gone from view and leaves a splash. The child counts back to what is left.
// Tier 1: 4 or 5 at the start, 2 or 3 jump out.
// Tier 2: 6 to 9 at the start, 2 to 4 jump out.
// Tier 3: 9 to 12 at the start, 3 to 5 jump out.
// In every tier about one round in four empties the bag, counting back to 0.

const WORDS = {
  bag: "§mbag.bag",
  tag: "§mbag.tag",
  out: "§mbag.out",
  marks: "§mbag.marks",
  done: "§mbag.done",
  numbers: "§mbag.numbers",
  number: "§mbag.number",
  open: "§mbag.open",
  again: "§mbag.again",
  inside: "§mbag.inside",
  empty: "§mbag.empty",
};

export function marbleBag(rng: Rng, l: Level): Ask {
  const empties = ri(rng, 1, 4) === 1;
  // At least 2 jump out, and how many varies inside every tier, so there is no fixed "take away the same" rule.
  const out = ri(rng, byTier(l.tier, 2, 2, 3), byTier(l.tier, 3, 4, 5));
  // A bag that empties is a small one: all of its marbles jump out.
  const start = empties ? out : ri(rng, byTier(l.tier, 4, 6, 9), byTier(l.tier, 5, 9, 12));
  const left = start - out;
  const max = byTier(l.tier, 5, 9, 12);

  const options: Ask["options"] = Array.from({ length: max + 1 }, (_, n) => ({ id: String(n), label: String(n) }));
  const misconception: Record<string, string> = {};
  const slip = (value: number, tag: string): void => {
    const id = String(value);
    if (value >= 0 && value <= max && value !== left) misconception[id] ??= tag;
  };
  slip(start, "start");
  slip(start + out, "way");
  slip(out, "moves");
  slip(left - 1, "near");
  slip(left + 1, "near");
  for (let n = 0; n <= max; n++) slip(n, "count");

  return {
    game: "marblebag",
    payload: { start, out, max, words: WORDS },
    correctId: String(left),
    options,
    prompt: "marblebag",
    vars: { n: start },
    misconception,
  };
}
