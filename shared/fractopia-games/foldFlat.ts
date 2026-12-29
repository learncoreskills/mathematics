import { randInt, type ActivityQuestion, type Rng } from "@learncoreskills/activity-kit";

import type { Ask } from "./families.js";

// Pastry Fold (K, halves of shapes): the child drags a corner of a pastry sheet onto a dot, which folds the sheet, and
// says "they match" only when the two sides cover each other exactly. Tier 1: upright sheets. Tier 2: turned sheets,
// with shapes whose fold line is slanted. Tier 3: the sheet already has one fold, and a different one is needed.

export type Point = [number, number];

export type FoldShape = "square" | "rectangle" | "triangle" | "house" | "diamond" | "kite" | "trapezoid" | "arrow" | "heart" | "hexagon" | "gem";

/** Upright outlines around (0,0). Every side is long enough for its two corners and its middle dot to be told apart. */
export const FOLD_SHAPES: Record<FoldShape, Point[]> = {
  square: [[-55, -55], [55, -55], [55, 55], [-55, 55]],
  rectangle: [[-75, -42], [75, -42], [75, 42], [-75, 42]],
  triangle: [[0, -70], [55, 50], [-55, 50]],
  house: [[0, -75], [60, -25], [60, 55], [-60, 55], [-60, -25]],
  diamond: [[0, -80], [50, 0], [0, 80], [-50, 0]],
  kite: [[0, -72], [55, -20], [0, 80], [-55, -20]],
  trapezoid: [[-40, -45], [40, -45], [75, 45], [-75, 45]],
  arrow: [[0, -70], [70, 40], [0, 5], [-70, 40]],
  heart: [[0, -15], [50, -72], [88, -6], [0, 80], [-88, -6], [-50, -72]],
  // Regular: the exact width, so that every one of its folds lands edge on edge.
  hexagon: [[0, -76], [38 * Math.sqrt(3), -38], [38 * Math.sqrt(3), 38], [0, 76], [-38 * Math.sqrt(3), 38], [-38 * Math.sqrt(3), -38]],
  gem: [[0, -85], [58, -40], [58, 40], [0, 85], [-58, 40], [-58, -40]],
};

const TIERS: { shapes: FoldShape[]; turns: number[] }[] = [
  { shapes: ["square", "rectangle", "triangle", "house", "diamond", "heart", "arrow", "trapezoid", "kite"], turns: [0, 180] },
  { shapes: ["rectangle", "triangle", "house", "kite", "trapezoid", "arrow"], turns: [45, 90, 135, 225, 270, 315] },
  // Only shapes with two or more matching folds: one is already made.
  { shapes: ["square", "rectangle", "diamond", "hexagon", "gem"], turns: [20, 35, 60, 110, 150] },
];

export function outline(shape: FoldShape, turn: number): Point[] {
  const a = (turn * Math.PI) / 180;
  return FOLD_SHAPES[shape].map(([x, y]): Point => [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a)]);
}

/** The dots a corner can be dropped on: every corner, then the middle of every side. */
export function marks(poly: Point[]): Point[] {
  return [...poly, ...poly.map(([x, y], i): Point => [(x + poly[(i + 1) % poly.length]![0]) / 2, (y + poly[(i + 1) % poly.length]![1]) / 2])];
}

export interface FoldLine {
  mid: Point;
  /** Unit vector across the line, towards the side that is picked up. */
  n: Point;
}

/** The crease made by laying the point `from` on the point `to` (the two points are not on the crease). */
export function foldLine(from: Point, to: Point): FoldLine {
  const dx = from[0] - to[0];
  const dy = from[1] - to[1];
  const len = Math.hypot(dx, dy) || 1;
  return { mid: [(from[0] + to[0]) / 2, (from[1] + to[1]) / 2], n: [dx / len, dy / len] };
}

/** Signed distance from the line: positive on the picked-up side. */
export const offLine = (p: Point, line: FoldLine): number => (p[0] - line.mid[0]) * line.n[0] + (p[1] - line.mid[1]) * line.n[1];

export function reflect(p: Point, line: FoldLine): Point {
  const d = 2 * offLine(p, line);
  return [p[0] - d * line.n[0], p[1] - d * line.n[1]];
}

/** The part of the sheet on one side of the line (`side` 1: picked up, -1: stays). */
export function sidePart(poly: Point[], line: FoldLine, side: 1 | -1): Point[] {
  const out: Point[] = [];
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i]!;
    const b = poly[(i + 1) % poly.length]!;
    const da = side * offLine(a, line);
    const db = side * offLine(b, line);
    if (da >= -1e-6) out.push(a);
    if ((da > 1e-6 && db < -1e-6) || (da < -1e-6 && db > 1e-6)) {
      const t = da / (da - db);
      out.push([a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1])]);
    }
  }
  return out;
}

export const area = (p: Point[]): number =>
  Math.abs(p.reduce((s, [x, y], i) => s + x * p[(i + 1) % p.length]![1] - p[(i + 1) % p.length]![0] * y, 0)) / 2;

/** Whether folding on the line lays every corner on a corner. */
export const matches = (poly: Point[], line: FoldLine): boolean =>
  poly.every((p) => {
    const q = reflect(p, line);
    return poly.some((r) => Math.hypot(q[0] - r[0], q[1] - r[1]) < 0.5);
  });

const sameLine = (a: FoldLine, b: FoldLine): boolean =>
  Math.abs(a.n[0] * b.n[0] + a.n[1] * b.n[1]) > 0.999 && Math.abs(offLine(b.mid, a)) < 0.5;

export type Verdict = "half" | "uneven" | "sticks" | "old";

/** What laying mark `from` on mark `to` makes. `crease` is the fold the sheet already has (two corner numbers). */
export function judgeFold(poly: Point[], from: number, to: number, crease: [number, number] | null): Verdict {
  const dots = marks(poly);
  const line = foldLine(dots[from]!, dots[to]!);
  if (!matches(poly, line)) return Math.abs(area(sidePart(poly, line, 1)) - area(sidePart(poly, line, -1))) > 0.02 * area(poly) ? "uneven" : "sticks";
  return crease !== null && sameLine(line, foldLine(dots[crease[0]]!, dots[crease[1]]!)) ? "old" : "half";
}

/** One pair of corners for every different matching fold of the sheet. */
export function matchingFolds(poly: Point[]): [number, number][] {
  const found: { pair: [number, number]; line: FoldLine }[] = [];
  for (let i = 0; i < poly.length; i++) {
    for (let j = i + 1; j < poly.length; j++) {
      const line = foldLine(poly[i]!, poly[j]!);
      if (matches(poly, line) && !found.some((f) => sameLine(f.line, line))) found.push({ pair: [i, j], line });
    }
  }
  return found.map((f) => f.pair);
}

/**
 * A session's `unique` key that only forbids the same shape twice running (there are too few shapes to forbid any
 * repeat at all): a repeat gets the key of the question before it, so the session draws again.
 */
export function noShapeTwiceRunning(): (question: ActivityQuestion) => string {
  let shape = "";
  let key = "";
  return (question) => {
    const next = (question["payload"] as { shape: FoldShape }).shape;
    if (next !== shape) {
      shape = next;
      key = question.id;
    }
    return key;
  };
}

export function foldFlat(rng: Rng, tier: number): Ask {
  const level = Math.min(3, Math.max(1, tier));
  const { shapes, turns } = TIERS[level - 1]!;
  const shape = shapes[randInt(rng, 0, shapes.length - 1)]!;
  const turn = turns[randInt(rng, 0, turns.length - 1)]!;
  let crease: [number, number] | null = null;
  if (level === 3) {
    const folds = matchingFolds(outline(shape, turn));
    crease = folds[randInt(rng, 0, folds.length - 1)]!;
  }
  return {
    game: "fold-flat",
    payload: { shape, turn, crease },
    correctId: "half",
    options: [
      { id: "half", key: "o.foldHalf" },
      { id: "uneven", key: "o.foldUneven" },
      { id: "sticks", key: "o.foldSticks" },
      ...(crease !== null ? [{ id: "old", key: "o.foldOld" }] : []),
    ],
    prompt: ["foldFlat", "foldFlatTurn", "foldFlatNew"][level - 1]!,
    vars: {},
    misconception: { uneven: "uneven", sticks: "sticks", ...(crease !== null ? { old: "old" } : {}) },
  };
}
