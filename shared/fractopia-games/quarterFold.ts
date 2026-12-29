import { randInt, type ActivityQuestion, type Rng } from "@learncoreskills/activity-kit";

import type { Ask } from "./families.js";
import { area, offLine, reflect, sidePart, type FoldLine, type Point } from "./foldFlat.js";

// Fold Twice, Find Four (K, quarters of shapes): the child slides a fold line across a pastry and folds, then does it
// again on the folded pastry, opens it and names one part "a quarter". Tier 1: upright square or rectangle, big steps.
// Tier 2: turned pastry, more shapes, small steps. Tier 3: the four quarters must also have an ordered shape.

export type QuarterShape = "square" | "rectangle" | "diamond" | "circle";
/** The quarters a tier 3 order asks for. */
export type QuarterPiece = "blocks" | "strips" | "triangles";

export interface QuarterPayload {
  shape: QuarterShape;
  /** How far the whole pastry is turned on the table, in degrees. */
  turn: number;
  /** The ways the fold line can lie (the direction across it, in degrees, before the turn). */
  angles: number[];
  /** One step of the line, as a share of half the width of what is being folded. */
  step: number;
  /** The first and last place of the line, in steps from the middle. */
  reach: [number, number];
  /** Where the line starts, for the first and the second fold: never in the middle. */
  start: [{ angle: number; at: number }, { angle: number; at: number }];
  target: QuarterPiece | null;
}

export const QUARTER_SHAPES: Record<QuarterShape, Point[]> = {
  square: [[-70, -70], [70, -70], [70, 70], [-70, 70]],
  rectangle: [[-85, -50], [85, -50], [85, 50], [-85, 50]],
  diamond: [[0, -88], [58, 0], [0, 88], [-58, 0]],
  circle: Array.from({ length: 48 }, (_, i): Point => [75 * Math.cos((i * Math.PI) / 24), 75 * Math.sin((i * Math.PI) / 24)]),
};

/**
 * The fold made with the line at place `at` across what is folded so far. `n` points to the side that is picked up,
 * which is always the smaller one, so it lands on the pastry that stays.
 */
export function creaseAt(folded: Point[], angle: number, at: number, step: number): FoldLine {
  const a = (angle * Math.PI) / 180;
  const n: Point = [Math.cos(a), Math.sin(a)];
  const along = folded.map(([x, y]) => x * n[0] + y * n[1]);
  const lo = Math.min(...along);
  const hi = Math.max(...along);
  const offset = (lo + hi) / 2 + (at * step * (hi - lo)) / 2;
  const line: FoldLine = { mid: [n[0] * offset, n[1] * offset], n };
  return area(sidePart(folded, line, 1)) <= area(sidePart(folded, line, -1)) + 1e-6 ? line : { mid: line.mid, n: [-n[0], -n[1]] };
}

/** The crease as it shows on the layer that was folded over by `first`. */
function mirrored(line: FoldLine, first: FoldLine): FoldLine {
  const mid = reflect(line.mid, first);
  const tip = reflect([line.mid[0] + line.n[0], line.mid[1] + line.n[1]], first);
  return { mid, n: [tip[0] - mid[0], tip[1] - mid[1]] };
}

/** The parts of the opened pastry, cut out by the marks of both folds. */
export function openParts(shape: Point[], first: FoldLine, second: FoldLine): Point[][] {
  const stays = sidePart(shape, first, -1);
  const flap = sidePart(shape, first, 1);
  const onFlap = mirrored(second, first);
  return [
    sidePart(stays, second, -1),
    sidePart(stays, second, 1),
    sidePart(flap, onFlap, -1),
    sidePart(flap, onFlap, 1),
  ].filter((p) => p.length >= 3 && area(p) > 0.005 * area(shape));
}

/** What shape a quarter is: a triangle, a long strip, a block (square), or something else. */
export function pieceShape(part: Point[]): QuarterPiece | "other" {
  // Drop doubled points and points in the middle of a straight side.
  const corners = part.filter((p, i) => Math.hypot(p[0] - part[(i + 1) % part.length]![0], p[1] - part[(i + 1) % part.length]![1]) > 0.5);
  const turns = corners.filter((p, i) => {
    const a = corners[(i + corners.length - 1) % corners.length]!;
    const b = corners[(i + 1) % corners.length]!;
    return Math.abs((p[0] - a[0]) * (b[1] - p[1]) - (p[1] - a[1]) * (b[0] - p[0])) > 1;
  });
  if (turns.length === 3) return "triangles";
  if (turns.length !== 4) return "other";
  const sides = turns.map((p, i) => Math.hypot(p[0] - turns[(i + 1) % 4]![0], p[1] - turns[(i + 1) % 4]![1]));
  const [a, b, c] = sides as [number, number, number, number];
  const square = Math.abs((turns[1]![0] - turns[0]![0]) * (turns[2]![0] - turns[1]![0]) + (turns[1]![1] - turns[0]![1]) * (turns[2]![1] - turns[1]![1])) < 1;
  if (!square || Math.abs(a - c) > 1) return "other";
  const long = Math.max(a, b) / Math.min(a, b);
  return long > 3 ? "strips" : long < 1.05 ? "blocks" : "other";
}

export type QuarterVerdict = "quarter" | "uneven" | "shape";

/** Judges the opened pastry: four equal parts, and of the ordered shape if there is one. */
export function judgeQuarters(shape: Point[], parts: Point[][], target: QuarterPiece | null): QuarterVerdict {
  if (parts.length !== 4 || parts.some((p) => Math.abs(area(p) - area(shape) / 4) > 0.01 * area(shape))) return "uneven";
  return target !== null && parts.some((p) => pieceShape(p) !== target) ? "shape" : "quarter";
}

/** Both folds for the given line places, with what they make. */
export function foldTwice(payload: QuarterPayload, first: { angle: number; at: number }, second: { angle: number; at: number }) {
  const shape = QUARTER_SHAPES[payload.shape];
  const a = creaseAt(shape, first.angle, first.at, payload.step);
  const folded = sidePart(shape, a, -1);
  const b = creaseAt(folded, second.angle, second.at, payload.step);
  const parts = openParts(shape, a, b);
  return { parts, verdict: judgeQuarters(shape, parts, payload.target), lines: [a, b] as const };
}

/** Whether a point lies on the line (used to draw the marks). */
export const onLine = (p: Point, line: FoldLine): boolean => Math.abs(offLine(p, line)) < 0.01;

/** A session's `unique` key that only forbids the same pastry order twice running. */
export function noOrderTwiceRunning(): (question: ActivityQuestion) => string {
  let order = "";
  let key = "";
  return (question) => {
    const { shape, target } = question["payload"] as QuarterPayload;
    const next = `${shape} ${target}`;
    if (next !== order) {
      order = next;
      key = question.id;
    }
    return key;
  };
}

const one = <T>(rng: Rng, list: readonly T[]): T => list[randInt(rng, 0, list.length - 1)]!;

export function quarterFold(rng: Rng, tier: number): Ask {
  const level = Math.min(3, Math.max(1, tier));
  const shape = one<QuarterShape>(rng, level === 1 ? ["square", "rectangle"] : level === 2 ? ["square", "rectangle", "diamond", "circle"] : ["square"]);
  const target = level === 3 ? one<QuarterPiece>(rng, ["blocks", "strips", "triangles"]) : null;
  const angles = level === 3 ? [0, 45, 90, 135] : [0, 90];
  const near = level === 1 ? 1 : 2;
  const reach: [number, number] = [-randInt(rng, near, near + 1), randInt(rng, near, near + 1)];
  const places = Array.from({ length: reach[1] - reach[0] + 1 }, (_, i) => reach[0] + i).filter((k) => k !== 0);
  const begin = () => ({ angle: one(rng, angles), at: one(rng, places) });
  const payload: QuarterPayload = {
    shape,
    turn: level === 2 ? one(rng, [-40, -25, 20, 35]) : 0,
    angles,
    step: level === 1 ? 0.4 : 0.25,
    reach,
    start: [begin(), begin()],
    target,
  };
  const wrong = ["half", "whole", "uneven", ...(target !== null ? ["shape"] : [])];
  const keys: Record<string, string> = { quarter: "o.qfQuarter", half: "o.qfHalf", whole: "o.qfWhole", uneven: "o.qfUneven", shape: "o.qfShape" };
  return {
    game: "quarter-fold",
    payload: { ...payload },
    correctId: "quarter",
    options: ["quarter", ...wrong].map((id) => ({ id, key: keys[id]! })),
    prompt: target === null ? (level === 1 ? "quarterFold" : "quarterFoldTurn") : `quarterFold_${target}`,
    vars: {},
    misconception: Object.fromEntries(wrong.map((id) => [id, id])),
  };
}
