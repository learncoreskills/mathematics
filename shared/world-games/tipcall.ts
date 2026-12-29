import { shuffle, type Rng } from "@learncoreskills/activity-kit";

import { opts, pick, ri, type Ask, type Level } from "./common.js";

// Balance or Tilt (true or false equations, Balance Bay): three locked harbour scales each hold a number or a sum on
// both pans. Before letting go, the child calls each one: left goes down (false), level (true) or right down (false).
// Tier 1: one plus or minus against one number, on either side, totals to 10.
// Tier 2: a plus or minus on BOTH pans, totals to 12, no number shared, so the sides must each be worked out.
// Tier 3: totals to 20, three numbers on a pan, and tilted scales only 1 or 2 apart.
// A side is a list of signed terms: [8, -1] is 8 − 1.

export type TipCall = "left" | "level" | "right";
export const CALLS: readonly TipCall[] = ["left", "level", "right"];

export interface TipScale {
  id: string;
  left: number[];
  right: number[];
}

type Shape = "one" | "add" | "sub" | "three" | "mix";

export const sideValue = (terms: number[]): number => terms.reduce((a, b) => a + b, 0);
const biggest = (terms: number[]): number => Math.max(...terms.map(Math.abs));
export const truthOf = (s: { left: number[]; right: number[] }): TipCall => {
  const gap = sideValue(s.left) - sideValue(s.right);
  return gap === 0 ? "level" : gap > 0 ? "left" : "right";
};
/** A tilted scale where the pan with the biggest single number is NOT the pan that goes down. */
export const isTrap = (s: { left: number[]; right: number[] }): boolean => {
  const t = truthOf(s);
  if (t === "level") return false;
  const [down, up] = t === "left" ? [s.left, s.right] : [s.right, s.left];
  return biggest(down) < biggest(up);
};

/** One pan worth `value`, or null when the draw does not fit the shape. */
function drawSide(rng: Rng, shape: Shape, value: number, tier: number): number[] | null {
  if (value < 1) return null;
  switch (shape) {
    case "one":
      return [value];
    case "add": {
      const a = ri(rng, 1, 9);
      const b = value - a;
      return b >= 1 && b <= 9 ? [a, b] : null;
    }
    case "sub": {
      const b = ri(rng, 1, 9);
      const a = value + b;
      return a <= (tier <= 1 ? 10 : tier === 2 ? 12 : 20) ? [a, -b] : null;
    }
    case "three": {
      const a = ri(rng, 1, 9);
      const b = ri(rng, 1, 9);
      const c = value - a - b;
      return c >= 1 && c <= 9 ? [a, b, c] : null;
    }
    case "mix": {
      const a = ri(rng, 2, 9);
      const b = ri(rng, 2, 9);
      const c = a + b - value;
      return c >= 1 && c <= 9 ? [a, b, -c] : null;
    }
  }
}

const PAIRS: Record<number, readonly (readonly [Shape, Shape])[]> = {
  1: [["add", "one"], ["sub", "one"]],
  2: [["add", "add"], ["sub", "add"], ["sub", "sub"]],
  3: [["three", "add"], ["mix", "add"], ["sub", "add"], ["add", "add"]],
};
const RANGE: Record<number, readonly [number, number]> = { 1: [3, 10], 2: [4, 12], 3: [9, 18] };

function drawScale(rng: Rng, tier: number, call: TipCall, pair: readonly [Shape, Shape]): { left: number[]; right: number[] } {
  const [lo, hi] = RANGE[tier]!;
  for (;;) {
    const flip = ri(rng, 0, 1) === 1;
    const [ls, rs] = flip ? [pair[1], pair[0]] : pair;
    const base = ri(rng, lo, hi);
    const diff = call === "level" ? 0 : ri(rng, 1, tier === 1 ? 4 : tier === 2 ? 3 : 2);
    const lv = call === "right" ? base - diff : base;
    const rv = call === "left" ? base - diff : base;
    if (Math.min(lv, rv) < (tier === 1 ? 1 : lo - 2)) continue;
    const left = drawSide(rng, ls, lv, tier);
    const right = drawSide(rng, rs, rv, tier);
    if (left === null || right === null) continue;
    const l = left.map(Math.abs);
    const r = right.map(Math.abs);
    // From tier 2 no number sits on both pans; in tier 1 a level scale never shows the same number twice.
    if ((tier > 1 || call === "level") && l.some((n) => r.includes(n))) continue;
    // Three-number pans and the plain additions of tier 3 must reach past ten.
    if (tier === 3 && ls === "add" && rs === "add" && base < 11) continue;
    return { left, right };
  }
}

/** A round of three scales: one or two are level, and the shapes are mixed. */
function drawRound(rng: Rng, tier: number): { left: number[]; right: number[] }[] {
  for (;;) {
    const calls = [pick(rng, CALLS), pick(rng, CALLS), pick(rng, CALLS)];
    const levels = calls.filter((c) => c === "level").length;
    if (levels < 1 || levels > 2) continue;
    const pairs = calls.map(() => pick(rng, PAIRS[tier]!));
    const kinds = new Set(pairs.map((p) => p.join("+")));
    if (kinds.size < 2) continue;
    if (tier === 3 && pairs.filter((p) => p[0] === "three" || p[0] === "mix").length !== 1) continue;
    const scales = calls.map((c, i) => drawScale(rng, tier, c, pairs[i]!));
    // Tier 1 shows the single number on the left (7 = 8 − 1) and on the right, at least once each.
    if (tier === 1 && (!scales.some((s) => s.left.length === 1) || !scales.some((s) => s.right.length === 1))) continue;
    // From tier 2, "the pan with the biggest number goes down" must fail at least once.
    if (tier > 1 && !scales.some(isTrap)) continue;
    return scales;
  }
}

/** Why a wrong call might have been made on the first scale the child got wrong. */
function slip(calls: TipCall[], scales: TipScale[]): string {
  const i = scales.findIndex((s, k) => calls[k] !== truthOf(s));
  const s = scales[i]!;
  const said = calls[i]!;
  if (truthOf(s) === "level") return "missed-level";
  if (said === "level") return "called-level";
  const [chosen, other] = said === "left" ? [s.left, s.right] : [s.right, s.left];
  return biggest(chosen) > biggest(other) ? "big-number" : "wrong-side";
}

export function tipCall(rng: Rng, l: Level): Ask {
  const tier = Math.min(Math.max(l.tier, 1), 3);
  const scales: TipScale[] = shuffle(rng, drawRound(rng, tier)).map((s, i) => ({ id: `s${i}`, ...s }));
  const correctId = scales.map(truthOf).join(",");
  const all = CALLS.flatMap((a) => CALLS.flatMap((b) => CALLS.map((c) => [a, b, c])));
  const arrow: Record<TipCall, string> = { left: "⬋", level: "⚖", right: "⬊" };
  const options = opts(all.map((c) => c.join(","))).map((o, i) => ({ id: o.id, label: all[i]!.map((c) => arrow[c]).join(" ") }));
  const misconception: Record<string, string> = {};
  for (const calls of all) if (calls.join(",") !== correctId) misconception[calls.join(",")] = slip(calls, scales);
  const word = (k: string): string => `§tc.${k}`;
  return {
    game: "tipcall",
    payload: {
      scales,
      words: {
        scale: word("scale"),
        left: word("left"),
        level: word("level"),
        right: word("right"),
        rule: word("rule"),
        go: word("go"),
        yes: word("yes"),
        no: word("no"),
      },
    },
    correctId,
    options,
    prompt: "tipCall",
    vars: {},
    misconception,
  };
}
