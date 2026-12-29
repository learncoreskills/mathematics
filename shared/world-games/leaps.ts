import { ri, type Ask, type Level } from "./common.js";

// Cheetah Leaps (two-digit ± two-digit in the head, Zoomia): the child makes the second number as one big hop (tens) and
// one small hop (ones) from the first number, and writes where each hop lands.
// Tier 1: the ones do not cross a ten. Tier 2: they do. Both ask for the tens-and-ones split.
// Tier 3: the second number is just under a ten, so one ten too far and back (+20 then −1) is right too.

export type LeapVerdict = "right" | "direction" | "swapped" | "further" | "hops" | "notsplit" | "mid" | "turned" | "ten" | "land";

/** a + b, or a − b when `sub`; both numbers have two digits. */
export interface LeapSum {
  a: number;
  b: number;
  sub: boolean;
  /** Only the tens-and-ones split counts: no hopping too far and coming back. */
  exact: boolean;
}

/** The signed hops (negative = backwards) and where the child says each one lands. */
export interface LeapEntry {
  big: number;
  small: number;
  mid: number;
  end: number;
}

export function judgeLeap({ a, b, sub, exact }: LeapSum,{ big, small, mid, end }: LeapEntry): LeapVerdict {
  const sign = sub ? -1 : 1;
  if (big + small !== sign * b) {
    if (big + small === -sign * b) return "direction";
    const tens = Math.floor(b / 10);
    const ones = b % 10;
    if (big === sign * 10 * (tens + 1) && small === sign * (10 - ones)) return "further";
    return Math.abs(big) === 10 * ones || Math.abs(small) === tens ? "swapped" : "hops";
  }
  if (exact && big !== sign * (b - (b % 10))) return "notsplit";
  if (mid !== a + big) return "mid";
  if (end === mid + small) return "right";
  if (end === mid - small) return "turned";
  return Math.abs(end - (mid + small)) === 10 ? "ten" : "land";
}

function numbers(rng: Parameters<typeof ri>[0], tier: number, sub: boolean): { a: number; b: number } {
  // Gentle numbers: at most 89, and every landing (one ten too far included) keeps two digits.
  // Exchange when taking away comes only at tier 3.
  const bTens = tier <= 1 ? ri(rng, 1, 2) : tier === 2 ? ri(rng, sub ? 2 : 1, sub ? 4 : 3) : ri(rng, 2, 3);
  const aTens = sub ? ri(rng, bTens + 2, Math.min(8, bTens + (tier >= 3 ? 5 : 4))) : ri(rng, 1, tier <= 1 ? 5 : 4);
  let aOnes: number;
  let bOnes: number;
  if (tier <= 1) {
    bOnes = ri(rng, 1, 4);
    aOnes = sub ? ri(rng, bOnes + 1, 9) : ri(rng, 1, 9 - bOnes);
  } else if (tier === 2 && sub) {
    aOnes = ri(rng, 4, 9);
    bOnes = ri(rng, 3, aOnes - 1);
  } else if (tier === 2) {
    aOnes = ri(rng, 2, 9);
    // Never lands on a round ten: there is always something to work out.
    bOnes = ri(rng, 11 - aOnes, 9);
  } else {
    bOnes = ri(rng, 7, 9);
    aOnes = sub ? ri(rng, 1, bOnes - 1) : ri(rng, 11 - bOnes, 9);
  }
  return { a: aTens * 10 + aOnes, b: bTens * 10 + bOnes };
}

export function leaps(rng: Parameters<typeof ri>[0], l: Level): Ask {
  // Folded from ten values: seed 1 adds and seed 2 takes away, so the first rounds of every tier show both.
  const sub = ri(rng, 0, 9) % 2 === 1;
  const { a, b } = numbers(rng, l.tier, sub);
  const near = l.tier >= 3;
  const slips: LeapVerdict[] = ["direction", "swapped", "further", "hops", "notsplit", "mid", "turned", "ten", "land"];
  const words = ["track", "start", "big", "small", "forward", "back", "land1", "land2", "empty", "digit", "erase", "keys"];
  return {
    game: "leaps",
    payload: { a, b, sub, exact: !near, words: Object.fromEntries(words.map((w) => [w, `§leaps.${w}`])) },
    correctId: "right",
    options: ["right", ...slips].map((id) => ({ id, label: `§leaps.slip.${id}` })),
    prompt: `leaps${near ? "Near" : ""}${sub ? "Sub" : "Add"}`,
    // `next`: the whole ten just above b, the big hop that goes too far.
    vars: { a, b, op: sub ? "−" : "+", next: b - (b % 10) + 10 },
    title: "fl.leaps",
    misconception: Object.fromEntries(slips.map((id) => [id, id])),
  };
}
