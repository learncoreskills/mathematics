import { randInt, type Rng } from "@learncoreskills/activity-kit";

import type { Ask } from "./families.js";

// Look-Alike Cuts: square cakes cut in many ways. The child sorts each one into halves, thirds or quarters, and (from
// tier 2) into "not equal". The answer is one letter per cake, in tray order: `h`, `t`, `q` or `n`.

export type CutPoint = [number, number];
export type ShareBin = "h" | "t" | "q" | "n";

export interface ShareSortPayload {
  /** The boxes the child can use. */
  bins: ShareBin[];
  /** Whether every cake shows a 6 x 6 grid of little squares. */
  grid: boolean;
  /** Each cake: the outlines of its shares, in a 120 x 120 square. */
  cakes: CutPoint[][][];
}

const S = 120;

const box = (x0: number, y0: number, x1: number, y1: number): CutPoint[] => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
const upright = (...xs: number[]): CutPoint[][] => [0, ...xs].map((x, i) => box(x, 0, xs[i] ?? S, S));
/** Lines from each side to one point: in the middle, four matching shares that are turned. */
const pinwheel = (x: number, y: number): CutPoint[][] => [
  [[0, 0], [30, 0], [x, y], [0, 90]],
  [[S, 0], [S, 30], [x, y], [30, 0]],
  [[S, S], [90, S], [x, y], [S, 30]],
  [[0, S], [0, 90], [x, y], [90, S]],
];
/** A strip on the left, the rest cut into equal layers. */
const strip = (width: number, layers: number): CutPoint[][] => [
  box(0, 0, width, S),
  ...Array.from({ length: layers }, (_, i) => box(width, (i * S) / layers, S, ((i + 1) * S) / layers)),
];
const cross = (x: number, y: number): CutPoint[][] => [box(0, 0, x, y), box(x, 0, S, y), box(0, y, x, S), box(x, y, S, S)];
/** Lines from four corners to one point. */
const star = (x: number, y: number): CutPoint[][] => [
  [[0, 0], [S, 0], [x, y]],
  [[S, 0], [S, S], [x, y]],
  [[S, S], [0, S], [x, y]],
  [[0, S], [0, 0], [x, y]],
];
/** One line from the left side to the right side. */
const slope = (left: number, right: number): CutPoint[][] => [
  [[0, 0], [S, 0], [S, right], [0, left]],
  [[0, left], [S, right], [S, S], [0, S]],
];

// In an equal cut, the shares of one cake match in shape (turned or flipped), except `tee3` and `block3`: those are only
// used from tier 2, where every cake shows a grid, so the child can count the little squares in each share.
export const CUTS: Record<string, CutPoint[][]> = {
  across: upright(60),
  diagonal: [[[0, 0], [S, 0], [S, S]], [[0, 0], [S, S], [0, S]]],
  slant: slope(30, 90),
  zigzag: [
    [[0, 0], [84, 0], [84, 60], [36, 60], [36, S], [0, S]],
    [[84, 0], [S, 0], [S, S], [36, S], [36, 60], [84, 60]],
  ],
  strips3: upright(40, 80),
  flats3: [box(0, 0, S, 40), box(0, 40, S, 80), box(0, 80, S, S)],
  // Thirds with different shapes: 12 little squares of the 6 x 6 grid each.
  tee3: strip(40, 2),
  block3: [box(0, 0, 60, 80), box(60, 0, S, 80), box(0, 80, S, S)],
  strips4: upright(30, 60, 90),
  cross: cross(60, 60),
  star: star(60, 60),
  pinwheel: pinwheel(60, 60),
  // Cuts that leave shares of different sizes.
  offAcross: upright(40),
  offSlope: slope(24, 48),
  offCorner: slope(0, 60),
  offStrips3: upright(20, 100),
  offTee3: strip(60, 2),
  offStrips4: upright(20, 60, 100),
  offCross: cross(40, 40),
  offStar: star(36, 60),
  offPinwheel: pinwheel(40, 40),
  offTee4: strip(60, 3),
};

interface Level {
  h: string[];
  t: string[];
  q: string[];
  n: string[];
}

const LEVELS: Level[] = [
  { h: ["across", "diagonal"], t: ["strips3", "flats3"], q: ["strips4", "cross", "star"], n: [] },
  { h: ["across", "diagonal", "slant"], t: ["strips3", "flats3", "tee3", "block3"], q: ["strips4", "cross", "star"], n: ["offAcross", "offStrips3", "offStrips4", "offCross", "offTee3"] },
  { h: ["diagonal", "slant", "zigzag"], t: ["strips3", "flats3", "tee3", "block3"], q: ["cross", "star", "pinwheel"], n: ["offSlope", "offCorner", "offTee3", "offStar", "offPinwheel", "offTee4"] },
];

/** Equal cuts that are harder to judge: slanted or bent lines, or shares of different shapes. */
const HARD = ["slant", "zigzag", "pinwheel", "tee3", "block3"];
const CAKES = 4;

/**
 * A new random stream made from several draws and the tier, so that the tray order and the mix of answers do not repeat
 * from one tier or nearby round to the next.
 */
function scramble(rng: Rng, level: number): Rng {
  let seed = (2166136261 ^ level) >>> 0;
  for (let i = 0; i < 4; i++) seed = Math.imul(seed ^ Math.floor(rng() * 4294967296), 16777619) >>> 0;
  return () => {
    seed = (seed + 0x6d2b79f5) >>> 0;
    let v = Math.imul(seed ^ (seed >>> 15), seed | 1);
    v ^= v + Math.imul(v ^ (v >>> 7), v | 61);
    return ((v ^ (v >>> 14)) >>> 0) / 4294967296;
  };
}

const pick = <T>(rng: Rng, items: readonly T[]): T => items[randInt(rng, 0, items.length - 1)]!;

/** Turns and flips a cake: eight ways to lay the same square. */
function lay(pieces: CutPoint[][], way: number): CutPoint[][] {
  return pieces.map((piece) =>
    piece.map(([x, y]): CutPoint => {
      const [a, b] = way & 4 ? [y, x] : [x, y];
      return [way & 1 ? S - a : a, way & 2 ? S - b : b];
    }),
  );
}

export function shareSort(source: Rng, tier: number): Ask {
  const level = Math.min(3, Math.max(1, tier));
  const rng = scramble(source, level);
  const pool = LEVELS[level - 1]!;
  const bins: ShareBin[] = level === 1 ? ["h", "t", "q"] : ["h", "t", "q", "n"];

  // The box of each cake, drawn place by place: any mix, as long as two cakes share a name.
  const count = (all: ShareBin[], bin: ShareBin): number => all.filter((b) => b === bin).length;
  const fits = (all: ShareBin[]): boolean =>
    bins.every((b) => count(all, b) <= Math.min(b === "n" ? 2 : 3, pool[b].length)) && (["h", "t", "q"] as const).some((b) => count(all, b) >= 2);
  let letters: ShareBin[];
  do letters = Array.from({ length: CAKES }, () => pick(rng, bins));
  while (!fits(letters));

  // From tier 3, one equal cake is always a hard one.
  const places = letters.map((_, i) => i);
  const hardAt = level === 3 ? pick(rng, places.filter((i) => letters[i] !== "n")) : -1;
  const used: string[] = [];
  const tray: { cut: string; bin: ShareBin }[] = [];
  for (const i of [...places].sort((a, b) => Number(b === hardAt) - Number(a === hardAt))) {
    const bin = letters[i]!;
    const cut = pick(rng, pool[bin].filter((c) => !used.includes(c) && (i !== hardAt || HARD.includes(c))));
    used.push(cut);
    tray[i] = { cut, bin };
  }

  const correct = tray.map((c) => c.bin).join("");

  // Every way of filling the boxes is an answer the child can give, so each one is an option.
  let answers = [""];
  for (let i = 0; i < CAKES; i++) answers = answers.flatMap((a) => bins.map((b) => a + b));

  const misconception: Record<string, string> = {};
  for (const answer of answers) {
    if (answer === correct) continue;
    const named = tray.some((c, i) => c.bin === "n" && answer[i] !== "n");
    const refused = tray.some((c, i) => c.bin !== "n" && answer[i] === "n");
    misconception[answer] = named ? "unequal" : refused ? "shape" : "count";
  }

  // Upright and flat strips are two different cuts, so neither is turned into the other.
  const ways = (cut: string): number => (cut === "strips3" || cut === "flats3" ? 3 : 7);
  const payload: ShareSortPayload = { bins, grid: level > 1, cakes: tray.map((c) => lay(CUTS[c.cut]!, randInt(rng, 0, ways(c.cut)))) };
  return {
    game: "share-sort",
    payload: { ...payload },
    correctId: correct,
    options: answers.map((id) => ({ id, label: id })),
    prompt: level === 1 ? "cakeSortNames" : "cakeSortEqual",
    vars: {},
    misconception,
  };
}
