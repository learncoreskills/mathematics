import { shuffle, type Rng } from "@learncoreskills/activity-kit";

import type { Ask, Level } from "./common.js";

// Mirror Dominoes (doubles and halves, Zoomia): a tyre domino whose two halves mirror each other. The child dials the
// missing numbers. Tier 1: halves 2 to 5, the double round shows tyres. Tier 2: halves 6 to 10, numbers only.
// Tier 3: two linked dominoes, so the child doubles twice or halves twice without leaving 20.

export type MirrorMode = "pips" | "plain" | "chain";
export type MirrorKind = "double" | "half";
export type MirrorVerdict = "right" | "mirror" | "onehalf" | "total" | "uneven" | "sum" | "first" | "stop" | "second";

/** The half numbers (the smallest number of the domino) a tier can use. */
export const mirrorHalves = (tier: number): number[] => (tier === 2 ? [6, 7, 8, 9, 10] : [2, 3, 4, 5]);

/** The number printed on the domino: the half to double, or the whole to halve. */
export const mirrorGiven = (mode: MirrorMode, kind: MirrorKind, h: number): number =>
  kind === "double" ? h : mode === "chain" ? 4 * h : 2 * h;

export const mirrorSlips = (mode: MirrorMode, kind: MirrorKind): MirrorVerdict[] =>
  mode === "chain" ? ["first", "stop", "second"] : kind === "double" ? ["mirror", "onehalf", "total"] : ["uneven", "mirror", "sum"];

/** Judges the two dialled numbers, in the order of their dials. */
export function judgeMirror(mode: MirrorMode, kind: MirrorKind, given: number, x: number, y: number): MirrorVerdict {
  if (mode === "chain") {
    // Double: top whole, then bottom whole. Half: bottom half, then top half.
    const first = kind === "double" ? 2 * given : given / 2;
    const second = kind === "double" ? 4 * given : given / 4;
    if (x !== first) return "first";
    if (y === second) return "right";
    return y === x ? "stop" : "second";
  }
  if (kind === "double") {
    // Mirror half, then the whole domino.
    if (x !== given) return "mirror";
    if (y === 2 * given) return "right";
    return y === given ? "onehalf" : "total";
  }
  // Left half, then right half.
  if (x === y) return 2 * x === given ? "right" : "sum";
  return x + y === given ? "uneven" : "mirror";
}

export function mirrorDomino(rng: Rng, l: Level): Ask {
  const mode: MirrorMode = l.tier <= 1 ? "pips" : l.tier === 2 ? "plain" : "chain";
  const cases = mirrorHalves(l.tier).flatMap((h) => (["double", "half"] as const).map((kind) => ({ h, kind })));
  // A full shuffle rather than one draw: neighbouring seeds then seldom land on the same domino.
  const { h, kind } = shuffle(rng, cases)[0]!;
  const given = mirrorGiven(mode, kind, h);
  const slips = mirrorSlips(mode, kind);
  const words = ["mirror", "whole", "left", "right", "topWhole", "bottomWhole", "bottomHalf", "topHalf", "domino", "top", "bottom", "tyres", "double", "halfOf", "nextDouble", "nextHalf"];
  const prompt =
    mode === "chain"
      ? kind === "double" ? "dominoChainDouble" : "dominoChainHalf"
      : kind === "half" ? "dominoHalf" : mode === "pips" ? "dominoPips" : "dominoDouble";
  return {
    game: "mirrordomino",
    payload: { mode, kind, given, words: Object.fromEntries(words.map((w) => [w, `§mirrordomino.${w}`])) },
    correctId: "right",
    options: ["right", ...slips].map((id) => ({ id, label: `§mirrordomino.${id}` })),
    prompt,
    vars: { n: given, w: given },
    misconception: Object.fromEntries(slips.map((id) => [id, id])),
  };
}
