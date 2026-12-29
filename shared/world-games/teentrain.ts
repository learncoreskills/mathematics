import { shuffle, type Rng } from "@learncoreskills/activity-kit";

import { pick, type Ask, type Level } from "./common.js";

// Teen Train (K, first look at bridging into 11-20): two carriages, `a` cargo in the front one (ten places) and `b` in the
// back one. The child moves cargo one piece at a time from the back carriage into the front one until the front is full
// (that is the ten), then reads what is on the train: ten and what is left in the back, a teen number.
// Answer: the plate number, a + b ("13"). The moving is the bridge: the front carriage can only take 10 - a pieces.
// Tier 1: the back carriage is a ten-frame, so the left-over pieces can be seen; a is 8 or 9, b up to 5.
// Tier 2: the back carriage is a loose heap that must be counted; a is 6 to 9, b up to 7.
// Tier 3: the back wagon is shut and shows only its number (it never changes): the child works out the rest;
// a is 5 to 9, b up to 9.

export interface TeenCase {
  a: number;
  b: number;
  /** Pieces that fit in the front carriage. */
  gap: number;
  /** Pieces left in the back carriage once the front is full. */
  rest: number;
  /** What is on the train: a + b. */
  teen: number;
}

export function teenCase(a: number, b: number): TeenCase {
  return { a, b, gap: 10 - a, rest: b - (10 - a), teen: a + b };
}

/** The starts and largest second number of each tier. */
export const TEEN_RANGE = [
  { lo: 8, hi: 9, bMax: 5 },
  { lo: 6, hi: 9, bMax: 7 },
  { lo: 5, hi: 9, bMax: 9 },
] as const;

const CARGO = ["🐚", "🥥", "🐟", "🍍"] as const;
const MODES = ["open", "pile", "closed"] as const;

/** The wrong plates a child can pick, most typical first, each with the slip behind it. */
export function teenSlips(c: TeenCase): { n: number; tag: string }[] {
  const all: { n: number; tag: string }[] = [
    { n: 10, tag: "ten" },
    { n: 10 + c.b, tag: "whole" },
    { n: c.rest, tag: "rest" },
    { n: c.a, tag: "first" },
    { n: c.teen + 1, tag: "offOne" },
    { n: c.teen - 1, tag: "offOne" },
    { n: c.teen + 2, tag: "off" },
    { n: c.teen - 2, tag: "off" },
  ];
  const seen = new Set<number>();
  return all.filter(({ n }) => {
    if (n < 1 || n > 19 || n === c.teen || seen.has(n)) return false;
    seen.add(n);
    return true;
  });
}

export function teenTrain(rng: Rng, l: Level): Ask {
  const tier = Math.min(3, Math.max(1, l.tier));
  const range = TEEN_RANGE[tier - 1]!;
  // Cut into slices so that neighbouring seeds, such as 1 and 2, roll different numbers.
  const slice = (lo: number, hi: number): number => lo + (Math.floor(rng() * (hi - lo + 1) * 7) % (hi - lo + 1));
  const a = slice(range.lo, range.hi);
  const b = slice(11 - a, range.bMax);
  const c = teenCase(a, b);
  const mode = MODES[tier - 1]!;

  // Four wrong plates; at least two of them are teens, so the only teen on the board is never the answer.
  const pool = shuffle(rng, teenSlips(c));
  const teens = pool.filter((s) => s.n > 10);
  const chosen = teens.slice(0, 2);
  for (const s of pool) if (chosen.length < 4 && !chosen.includes(s)) chosen.push(s);
  const plates = shuffle(rng, [{ n: c.teen, tag: "" }, ...chosen.slice(0, 4)]);

  const options = plates.map((p) => ({ id: String(p.n), label: String(p.n) }));
  return {
    game: "teentrain",
    payload: {
      a,
      b,
      mode,
      icon: pick(rng, CARGO),
      plates: plates.map((p) => p.n),
      words: {
        train: "§tt.train",
        front: "§tt.front",
        back: "§tt.back",
        seat: "§tt.seat",
        taken: "§tt.taken",
        empty: "§tt.empty",
        counter: "§tt.counter",
        wagon: "§tt.wagon",
        move: "§tt.move",
        plate: "§tt.plate",
        how: `§tt.how.${mode}`,
        full: "§tt.full",
        ask: "§tt.ask",
      },
    },
    correctId: String(c.teen),
    options,
    prompt: `teentrain.t${String(tier)}`,
    vars: { a, b, g: c.gap, r: c.rest, s: c.teen },
    title: "op.teentrain",
    misconception: Object.fromEntries(plates.filter((p) => p.tag !== "").map((p) => [String(p.n), p.tag])),
  };
}
