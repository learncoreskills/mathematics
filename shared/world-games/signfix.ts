import { shuffle, type Rng } from "@learncoreskills/activity-kit";

import { ri, type Ask, type Level } from "./common.js";

// Beaver's Signs (numeral formation, Counting Creek): a beaver painted numbers on signs and got some the wrong way. The
// dots under a sign say which number it should show; the child repairs the wrong ones and leaves the good ones alone.
// Tier 1: one digit, some backwards. Tier 2: one digit, backwards or upside down. Tier 3: teens and 20, a digit
// backwards or the two digits in the wrong places.

/** One painted digit: `h` = back to front, `v` = upside down. */
export interface PaintedDigit {
  d: string;
  h: boolean;
  v: boolean;
}

export interface BeaverSign {
  /** The number the dots show. */
  value: number;
  /** The digits as painted, left to right. */
  digits: PaintedDigit[];
}

export type SignVerdict = "right" | "untouched" | "spoiled" | "back" | "down" | "order";

/** Digits that look the same back to front. */
const SAME_BACK = ["0", "8"];
/** Digits that look (nearly) the same upside down. */
const SAME_DOWN = ["0", "3", "8"];

const looksBack = (p: PaintedDigit): boolean => p.h && !SAME_BACK.includes(p.d);
const looksDown = (p: PaintedDigit): boolean => p.v && !SAME_DOWN.includes(p.d);
const inOrder = (s: BeaverSign): boolean => s.digits.map((p) => p.d).join("") === String(s.value);

export const signIsRight = (s: BeaverSign): boolean => inOrder(s) && !s.digits.some((p) => looksBack(p) || looksDown(p));

/** Judges the signs as the child left them (`now`) against how the beaver painted them (`start`). */
export function judgeSigns(start: readonly BeaverSign[], now: readonly BeaverSign[]): SignVerdict {
  if (now.every(signIsRight)) return "right";
  if (JSON.stringify(start) === JSON.stringify(now)) return "untouched";
  if (now.some((s, i) => !signIsRight(s) && signIsRight(start[i]!))) return "spoiled";
  if (!now.every(inOrder)) return "order";
  return now.some((s) => s.digits.some(looksDown)) ? "down" : "back";
}

// Drawn from 0..999 and folded, so that neighbouring seeds (whose first draws are close) give different rounds.
const from = (rng: Rng, lo: number, hi: number): number => lo + (ri(rng, 0, 999) % (hi - lo + 1));

const DIGITS = [2, 3, 4, 5, 6, 7, 9];
const TEENS = [12, 13, 14, 15, 16, 17, 19, 20];

type Fault = "none" | "back" | "down" | "order";

function paint(rng: Rng, value: number, fault: Fault): BeaverSign {
  const digits = [...String(value)].map((d) => ({ d, h: false, v: false }));
  if (fault === "order") digits.reverse();
  if (fault === "down") digits[0]!.v = true;
  if (fault === "back") {
    // A backwards 1 is very hard to see, so in a two-digit number it is the other digit that gets turned round.
    const able = digits.filter((p) => p.d !== "1" && !SAME_BACK.includes(p.d));
    able[from(rng, 0, able.length - 1)]!.h = true;
  }
  return { value, digits };
}

/** Which fault each sign gets: at least one of every kind the tier teaches, and at least one good sign. */
function faultsFor(rng: Rng, tier: number): Fault[] {
  if (tier === 1) {
    const bad = from(rng, 1, 3);
    return shuffle(rng, Array.from({ length: 4 }, (_, i): Fault => (i < bad ? "back" : "none")));
  }
  if (tier === 2) {
    const extra: Fault[] = [(["back", "down", "none"] as const)[from(rng, 0, 2)]!, (["back", "down", "none"] as const)[from(rng, 0, 2)]!];
    return shuffle(rng, ["back", "down", "none", ...extra]);
  }
  return shuffle(rng, ["back", "order", "none", (["back", "order", "none"] as const)[from(rng, 0, 2)]!]);
}

const WORDS = ["sign", "dots", "flip", "turn", "swap", "digit", "how"] as const;

export function signFix(rng: Rng, l: Level): Ask {
  const tier = Math.min(3, Math.max(1, l.tier));
  const faults = faultsFor(rng, tier);
  const pool = shuffle(rng, tier === 3 ? TEENS : DIGITS);
  const values = pool.slice(0, faults.length);
  // Some digits cannot show an upside-down fault: give that sign a number that can.
  faults.forEach((fault, i) => {
    if (fault !== "down" || !SAME_DOWN.includes(String(values[i]))) return;
    const spare = pool.slice(faults.length).find((n) => !SAME_DOWN.includes(String(n)) && !values.includes(n));
    values[i] = spare!;
  });
  const verdicts: SignVerdict[] = ["right", "untouched", "spoiled", "back", ...(tier === 2 ? (["down"] as const) : tier === 3 ? (["order"] as const) : [])];
  return {
    game: "signfix",
    payload: {
      signs: faults.map((fault, i) => paint(rng, values[i]!, fault)),
      tool: tier === 2 ? "turn" : tier === 3 ? "swap" : "none",
      words: Object.fromEntries(WORDS.map((w) => [w, `§signfix.${w === "how" ? `how${String(tier)}` : w}`])),
    },
    correctId: "right",
    options: verdicts.map((v) => ({ id: v, label: `§signfix.v.${v}` })),
    prompt: `signfix.t${String(tier)}`,
    vars: {},
    title: "ns.signfix",
    misconception: Object.fromEntries(verdicts.flatMap((v) => (v === "right" ? [] : [[v, `signs-${v}`]]))),
  };
}
