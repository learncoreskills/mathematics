import { randInt, shuffle, type Rng } from "@learncoreskills/activity-kit";

import type { Ask } from "./families.js";

// Half Baskets: biscuits come down a belt, one part of each iced pink. The child tosses every biscuit into
// "a half" or "not a half". The answer is one letter per biscuit, in belt order: `y` (a half) or `n`.

export type Point = [number, number];

export interface Biscuit {
  /** The parts the biscuit is cut into, in a 100 x 100 box (a turned biscuit may stick out a little). */
  pieces: Point[][];
  /** The part with the pink icing. */
  shaded: number;
}

type Shape = "circle" | "square" | "rectangle" | "triangle" | "diamond";

const C = 50;
const OUTLINES: Record<Shape, Point[]> = {
  circle: Array.from({ length: 72 }, (_, i): Point => [C + 44 * Math.cos((i * Math.PI) / 36), C + 44 * Math.sin((i * Math.PI) / 36)]),
  square: [[10, 10], [90, 10], [90, 90], [10, 90]],
  rectangle: [[6, 22], [94, 22], [94, 78], [6, 78]],
  triangle: [[50, 8], [92, 86], [8, 86]],
  diamond: [[50, 6], [90, 50], [50, 94], [10, 50]],
};

/** Area of a simple polygon. */
export function area(poly: Point[]): number {
  return Math.abs(poly.reduce((sum, [x, y], i) => sum + x * poly[(i + 1) % poly.length]![1] - y * poly[(i + 1) % poly.length]![0], 0)) / 2;
}

/** The part of a convex polygon on one side of the line at `angle` degrees, `offset` away from the centre. */
function clip(poly: Point[], angle: number, offset: number, side: 1 | -1): Point[] {
  const a = (angle * Math.PI) / 180;
  const dist = ([x, y]: Point): number => side * (-Math.sin(a) * (x - C) + Math.cos(a) * (y - C) - offset);
  const out: Point[] = [];
  poly.forEach((p, i) => {
    const q = poly[(i + 1) % poly.length]!;
    const dp = dist(p);
    const dq = dist(q);
    if (dp <= 1e-9) out.push(p);
    if ((dp < -1e-9 && dq > 1e-9) || (dp > 1e-9 && dq < -1e-9)) {
      const t = dp / (dp - dq);
      out.push([p[0] + t * (q[0] - p[0]), p[1] + t * (q[1] - p[1])]);
    }
  });
  return out;
}

const cut = (poly: Point[], angle: number, offset = 0): Point[][] => [clip(poly, angle, offset, 1), clip(poly, angle, offset, -1)];

/** Where to cut so that one side holds `share` of the biscuit. */
function offsetFor(poly: Point[], angle: number, share: number): number {
  let lo = -80;
  let hi = 80;
  for (let i = 0; i < 50; i++) {
    const mid = (lo + hi) / 2;
    if (area(clip(poly, angle, mid, 1)) < share * area(poly)) lo = mid;
    else hi = mid;
  }
  return lo;
}

/** A zigzag cut down a square or rectangle. In the middle (`shift` 0) the two parts match by a half turn. */
function step(shape: "square" | "rectangle", shift: number): Point[][] {
  const [[x0, y0], , [x1, y1]] = OUTLINES[shape] as [Point, Point, Point, Point];
  const a = (x1 - x0) * 0.17;
  const m = C + shift * (x1 - x0);
  const zig: Point[] = [[m + a, y0], [m + a, C], [m - a, C], [m - a, y1]];
  return [[[x0, y0], ...zig, [x0, y1]], [[x1, y0], ...zig, [x1, y1]]];
}

/** `count` equal parts: strips or a cross on flat-sided biscuits, cake slices on a round one. */
function many(rng: Rng, shape: Shape, count: 3 | 4): Point[][] {
  const poly = OUTLINES[shape];
  if (shape === "circle") {
    const per = poly.length / count;
    return Array.from({ length: count }, (_, i): Point[] => [[C, C], ...Array.from({ length: per + 1 }, (__, k) => poly[(i * per + k) % poly.length]!)]);
  }
  if (shape === "diamond") return cut(poly, 0).flatMap((p) => cut(p, 90));
  if (count === 4 && rng() < 0.5) return cut(poly, 0).flatMap((p) => cut(p, 90));
  const angle = rng() < 0.5 ? 0 : 90;
  let rest = poly;
  const out: Point[][] = [];
  for (let k = count; k > 1; k--) {
    const at = offsetFor(rest, angle, 1 / k);
    out.push(clip(rest, angle, at, 1));
    rest = clip(rest, angle, at, -1);
  }
  return [...out, rest];
}

interface Level {
  count: number;
  shapes: Shape[];
  /** The small part of an unfair cut, as a share of the biscuit: nearer one half is harder to see. */
  share: number;
  parts: (3 | 4)[];
  turns: number[];
}

const LEVELS: Level[] = [
  { count: 4, shapes: ["circle", "square", "rectangle"], share: 0.22, parts: [4], turns: [0] },
  { count: 5, shapes: ["circle", "square", "rectangle", "triangle", "diamond"], share: 0.3, parts: [3, 4], turns: [0] },
  { count: 6, shapes: ["circle", "square", "rectangle", "triangle", "diamond"], share: 0.37, parts: [3, 4], turns: [-25, -15, 0, 15, 25] },
];

type Kind = "half" | "uneven" | "parts";

const pick = <T>(rng: Rng, items: readonly T[]): T => items[randInt(rng, 0, items.length - 1)]!;

/** The angles of a straight middle cut that leaves two equal parts. */
function fairAngles(shape: Shape, tier: number): number[] {
  if (shape === "triangle") return [90];
  if (tier === 1 || shape === "diamond") return [0, 90];
  if (shape === "rectangle") {
    const diagonal = (Math.atan(56 / 88) * 180) / Math.PI;
    return tier === 3 ? [0, 90, diagonal, -diagonal] : [0, 90];
  }
  return [0, 90, 45, 135];
}

function biscuit(rng: Rng, tier: number, kind: Kind): Biscuit {
  const level = LEVELS[tier - 1]!;
  let pieces: Point[][];
  if (kind === "parts") {
    const count = pick(rng, level.parts);
    // Three equal parts only where they are easy to draw truly: cake slices and strips.
    const shapes = level.shapes.filter((s) => s !== "triangle" && (count === 4 || s !== "diamond"));
    pieces = many(rng, pick(rng, shapes), count);
  } else if (tier === 3 && rng() < 0.3) {
    pieces = step(pick(rng, ["square", "rectangle"] as const), kind === "half" ? 0 : pick(rng, [-1, 1]) * (0.5 - level.share));
  } else {
    const shape = pick(rng, level.shapes);
    const poly = OUTLINES[shape];
    // A triangle cut flat across the middle looks fair to many children, and is not.
    const angles = shape === "triangle" && kind === "uneven" ? [0, 90] : fairAngles(shape, tier);
    const angle = pick(rng, angles);
    if (kind === "half") pieces = cut(poly, angle);
    else if (shape === "triangle" && angle === 0 && tier === 3) pieces = cut(poly, 0, offsetFor(poly, 0, 0.25));
    else pieces = cut(poly, angle, offsetFor(poly, angle, rng() < 0.5 ? level.share : 1 - level.share));
  }
  const turn = (pick(rng, level.turns) * Math.PI) / 180;
  const place = ([x, y]: Point): Point => {
    const [dx, dy] = [x - C, y - C];
    return [Math.round((C + dx * Math.cos(turn) - dy * Math.sin(turn)) * 100) / 100, Math.round((C + dx * Math.sin(turn) + dy * Math.cos(turn)) * 100) / 100];
  };
  return { pieces: pieces.map((p) => p.map(place)), shaded: randInt(rng, 0, pieces.length - 1) };
}

export function halfBaskets(rng: Rng, tier: number): Ask {
  const { count } = LEVELS[tier - 1]!;
  const halves = randInt(rng, 1, count - 1);
  // Every round has an unfair two-part cut, so counting the parts is never enough.
  const kinds: Kind[] = Array.from({ length: count }, (_, i) => (i < halves ? "half" : i === halves || rng() < 0.5 ? "uneven" : "parts"));
  const seen = new Set<string>();
  const round = shuffle(rng, kinds).map((kind) => {
    let made = biscuit(rng, tier, kind);
    for (let tries = 0; tries < 30 && seen.has(JSON.stringify(made.pieces)); tries++) made = biscuit(rng, tier, kind);
    seen.add(JSON.stringify(made.pieces));
    return { kind, made };
  });

  const correct = round.map((r) => (r.kind === "half" ? "y" : "n")).join("");
  // Every way of filling the baskets is an answer the child can give, so each one is an option.
  const answers = Array.from({ length: 2 ** count }, (_, n) => n.toString(2).padStart(count, "0").replaceAll("0", "n").replaceAll("1", "y"));

  const misconception: Record<string, string> = {};
  for (const answer of answers) {
    if (answer === correct) continue;
    const tossedIn = (kind: Kind): boolean => round.some((r, i) => r.kind === kind && answer[i] === "y");
    misconception[answer] = tossedIn("uneven") ? "uneven" : tossedIn("parts") ? "parts" : "missed";
  }

  return {
    game: "half-baskets",
    payload: { items: round.map((r) => r.made) },
    correctId: correct,
    options: answers.map((id) => ({ id, label: id })),
    prompt: "halfBaskets",
    vars: {},
    misconception,
  };
}
