import { shuffle, type Rng } from "@learncoreskills/activity-kit";

import { byTier, ri, type Ask, type Level } from "./common.js";

// Gem doors (even and odd to 10, Primoria K): number stones arrive one at a time and the child sends each through the
// "everyone has a partner" door or the "one left over" door. All doors are judged together at the end.
// Tier 1: 4 stones, 1 to 6, each with its loose gems to count and pair. Tier 2: 5 stones, 5 to 10, gems still shown.
// Tier 3: 6 stones, 1 to 10, the numeral only, so the pairs have to be pictured.

export const EVEN = "even";
export const ODD = "odd";

/** The door a number belongs to. */
export const doorOf = (n: number): typeof EVEN | typeof ODD => (n % 2 === 0 ? EVEN : ODD);

/** The answer as text, in the order the stones arrive: `7=odd,4=even`. */
export const doorAnswer = (numbers: number[], doors: (n: number) => string): string => numbers.map((n) => `${n}=${doors(n)}`).join(",");

const range = (lo: number, hi: number): number[] => Array.from({ length: hi - lo + 1 }, (_, i) => lo + i);

export function gemDoors(rng: Rng, l: Level): Ask {
  const count = byTier(l.tier, 4, 5, 6);
  const [lo, hi] = byTier(l.tier, [1, 6], [5, 10], [1, 10]) as [number, number];
  const all = range(lo, hi);
  const evens = all.filter((n) => n % 2 === 0);
  const odds = all.filter((n) => n % 2 === 1);
  // Both doors get at least one stone, and the split changes, so no fixed habit wins.
  const nEven = ri(rng, Math.max(1, count - odds.length), Math.min(evens.length, count - 1));
  const numbers = shuffle(rng, [...shuffle(rng, evens).slice(0, nEven), ...shuffle(rng, odds).slice(0, count - nEven)]);
  const correctId = doorAnswer(numbers, doorOf);
  const flipped = (n: number): string => (doorOf(n) === EVEN ? ODD : EVEN);
  // The typical slips, as whole answers. Any other mix of doors is still wrong, with the general hint.
  const slips: [string, string][] = [
    [doorAnswer(numbers, flipped), "swapped"],
    [doorAnswer(numbers, () => EVEN), "all-pairs"],
    [doorAnswer(numbers, () => ODD), "all-left"],
    ...numbers.map((slip): [string, string] => [
      doorAnswer(numbers, (n) => (n === slip ? flipped(n) : doorOf(n))),
      doorOf(slip) === ODD ? "missed-one" : "extra-one",
    ]),
  ];
  const options = [{ id: correctId, label: correctId }];
  const misconception: Record<string, string> = {};
  for (const [id, tag] of slips) {
    if (id === correctId || misconception[id] !== undefined) continue;
    options.push({ id, label: id });
    misconception[id] = tag;
  }
  return {
    game: "gemdoors",
    payload: {
      numbers,
      gems: l.tier <= 2,
      words: {
        stone: "§doors.stone",
        gems: "§doors.gems",
        waiting: "§doors.waiting",
        even: "§doors.even",
        odd: "§doors.odd",
        inside: "§doors.inside",
        back: "§doors.back",
        all: "§doors.all",
      },
    },
    correctId,
    options,
    prompt: "gemdoors",
    vars: {},
    title: "nt.gemdoors",
    misconception,
  };
}
