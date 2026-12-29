import type { Rng } from "@learncoreskills/activity-kit";

import { ri, type Ask, type Level } from "./common.js";

// Two Hands (parts of a number, Counting Creek): the child shows a number with fingers on a left and a right hand, keeps
// that way in a list, then finds a new one. Tier 1: whole 3-5, dots and finger counts, 2 ways. Tier 2: whole 5-7, every
// way, not told how many. Tier 3: whole 6-9, fingers hidden in mittens, left and right count, every way.

/** Fingers on the left hand and on the right hand. */
export type HandWay = readonly [number, number];

export type HandsVerdict = "right" | "empty" | "total" | "same" | "few" | "missing";

/** Every way to make `whole` with two hands. Unless `ordered`, swapped hands are one way (left is then the smaller). */
export function handWays(whole: number, ordered: boolean): HandWay[] {
  const ways: HandWay[] = [];
  for (let left = 0; left <= 5; left++) {
    const right = whole - left;
    if (right >= 0 && right <= 5 && (ordered || left <= right)) ways.push([left, right]);
  }
  return ways;
}

export function judgeHands(whole: number, want: number, ordered: boolean, every: boolean, kept: readonly HandWay[]): HandsVerdict {
  if (kept.length === 0) return "empty";
  if (kept.some(([l, r]) => l + r !== whole)) return "total";
  const named = new Set(kept.map(([l, r]) => (ordered ? `${String(l)}+${String(r)}` : `${String(Math.min(l, r))}+${String(Math.max(l, r))}`)));
  if (named.size < kept.length) return "same";
  if (named.size < want) return every ? "missing" : "few";
  return "right";
}

// Drawn from 0..999 and folded, so that neighbouring seeds (whose first draws are close) give different rounds.
const from = (rng: Rng, lo: number, hi: number): number => lo + (ri(rng, 0, 999) % (hi - lo + 1));

const RANGE: Record<number, [number, number]> = { 1: [3, 5], 2: [5, 7], 3: [6, 9] };

const WORDS = ["left", "right", "finger", "mitten", "more", "less", "keep", "kept", "and", "way", "sign"] as const;

export function twoHands(rng: Rng, l: Level): Ask {
  const tier = Math.min(3, Math.max(1, l.tier));
  const [lo, hi] = RANGE[tier]!;
  const whole = from(rng, lo, hi);
  const ordered = tier === 3;
  const every = tier > 1;
  const want = every ? handWays(whole, ordered).length : 2;
  const verdicts: HandsVerdict[] = ["right", "empty", "total", "same", every ? "missing" : "few"];
  const tag = (v: HandsVerdict) => (v === "same" && ordered ? "hands-twice" : `hands-${v}`);
  return {
    game: "twohands",
    payload: {
      whole,
      want,
      ordered,
      every,
      look: tier === 1 ? "counted" : tier === 2 ? "fingers" : "mittens",
      words: { ...Object.fromEntries(WORDS.map((w) => [w, `§twohands.${w}`])), how: `§twohands.how${String(tier)}` },
    },
    correctId: "right",
    options: verdicts.map((v) => ({ id: v, label: `§twohands.v.${v}` })),
    prompt: `twohands.t${String(tier)}`,
    vars: { n: whole },
    title: "ns.twohands",
    misconception: Object.fromEntries(verdicts.flatMap((v) => (v === "right" ? [] : [[v, tag(v)]]))),
  };
}
