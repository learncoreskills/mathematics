import { randInt, shuffle, type Rng } from "@learncoreskills/activity-kit";

import type { Ask } from "./families.js";

type Point = [number, number];

/** One piece of the picture: a polygon, or a slice of the circle from one turn fraction to another. */
export interface SignPiece {
  pts?: Point[];
  arc?: [number, number];
}

export interface SignWritePayload {
  pieces: SignPiece[];
  /** Index of the one coloured piece. */
  on: number;
  /** The digit tiles the child can put on the sign. */
  digits: number[];
  /** Whether the two boxes of the sign say what they count. */
  captions: boolean;
}

/** Area of a piece, in units that are only comparable inside one picture. */
export function pieceSize({ pts, arc }: SignPiece): number {
  if (arc !== undefined) return arc[1] - arc[0];
  const p = pts ?? [];
  return Math.abs(p.reduce((sum, [x, y], i) => sum + x * p[(i + 1) % p.length]![1] - p[(i + 1) % p.length]![0] * y, 0)) / 2;
}

type Shape = "circle" | "bar" | "square";

const one = <T>(rng: Rng, items: readonly T[]): T => items[randInt(rng, 0, items.length - 1)]!;

const rect = (x: number, y: number, w: number, h: number): Point[] => [
  [x, y],
  [x + w, y],
  [x + w, y + h],
  [x, y + h],
];

/** Strips or slices with the given sizes (in twelfths of the whole), in order. */
function cut(rng: Rng, shape: Shape, twelfths: readonly number[], turned: boolean): SignPiece[] {
  const start = shape === "circle" && turned ? randInt(rng, 0, 11) : 0;
  const flat = shape === "square" && rng() < 0.5;
  let at = 0;
  return twelfths.map((size) => {
    const from = at;
    at += size;
    if (shape === "circle") return { arc: [(start + from) / 12, (start + at) / 12] };
    if (shape === "bar") return { pts: rect(4 + (92 * from) / 12, 28, (92 * size) / 12, 44) };
    const [a, len] = [6 + (88 * from) / 12, (88 * size) / 12];
    return { pts: flat ? rect(6, a, 88, len) : rect(a, 6, len, 88) };
  });
}

/** Equal parts; a square may also be cut along its diagonals or into four little squares. */
function equalParts(rng: Rng, shape: Shape, d: number, fancy: boolean): SignPiece[] {
  if (fancy && shape === "square" && d !== 3 && rng() < 0.67) {
    const [a, b, c, e, m]: [Point, Point, Point, Point, Point] = [[6, 6], [94, 6], [94, 94], [6, 94], [50, 50]];
    if (d === 2) return (rng() < 0.5 ? [[a, b, c], [a, c, e]] : [[a, b, e], [b, c, e]]).map((pts) => ({ pts: pts as Point[] }));
    if (rng() < 0.5) return [[a, b, m], [b, c, m], [c, e, m], [e, a, m]].map((pts) => ({ pts: pts as Point[] }));
    return [rect(6, 6, 44, 44), rect(50, 6, 44, 44), rect(6, 50, 44, 44), rect(50, 50, 44, 44)].map((pts) => ({ pts }));
  }
  return cut(rng, shape, Array.from({ length: d }, () => 12 / d), fancy);
}

/** Cuts that leave the coloured piece worth one `d`th while the number of pieces is not `d`. Sizes in twelfths; the first is coloured. */
const UNEVEN: Record<number, number[][]> = {
  2: [
    [6, 3, 3],
    [6, 2, 2, 2],
  ],
  3: [
    [4, 4, 2, 2],
    [4, 8],
  ],
  4: [[3, 6, 3]],
};

function unevenParts(rng: Rng, shape: Shape, d: number): { pieces: SignPiece[]; on: number } {
  if (shape === "square") {
    // Little squares and a half, turned any of the four ways.
    const base: Point[][] = d === 2 ? [rect(0, 0, 44, 88), rect(44, 0, 44, 44), rect(44, 44, 44, 44)] : [rect(0, 0, 44, 44), rect(44, 0, 44, 44), rect(0, 44, 88, 44)];
    const turns = randInt(rng, 0, 3);
    const turn = ([x, y]: Point): Point => {
      let p: Point = [x, y];
      for (let i = 0; i < turns; i++) p = [88 - p[1], p[0]];
      return [p[0] + 6, p[1] + 6];
    };
    return { pieces: base.map((pts) => ({ pts: pts.map(turn) })), on: 0 };
  }
  const sizes = one(rng, UNEVEN[d]!);
  const order = shuffle(
    rng,
    sizes.map((_, i) => i),
  );
  return { pieces: cut(rng, shape, order.map((i) => sizes[i]!), true), on: order.indexOf(0) };
}

/**
 * Write the Sign: one piece of a treat is coloured; the child builds its fraction from digit tiles and picks how to
 * say it. Tier 1: circles and strips in equal parts, with the boxes labelled. Tier 2: squares too, turned and
 * diagonal cuts, no labels, more tiles. Tier 3: pieces of different sizes, so counting pieces is not enough.
 */
export function signWrite(rng: Rng, tier: number): Ask {
  const level = Math.min(3, Math.max(1, tier));
  const d = one(rng, [2, 3, 4]);
  // There is no square cut for uneven thirds.
  const shape: Shape = one(rng, level === 1 || (level === 3 && d === 3) ? (["circle", "bar"] as const) : (["circle", "bar", "square"] as const));
  let pieces: SignPiece[];
  let on: number;
  if (level === 3) ({ pieces, on } = unevenParts(rng, shape, d));
  else {
    pieces = equalParts(rng, shape, d, level === 2);
    on = randInt(rng, 0, d - 1);
  }
  const digits = level === 1 ? [1, 2, 3, 4] : [1, 2, 3, 4, 5, 6];

  const correct = `1/${d}`;
  const misconception: Record<string, string> = { "bad-words": "words" };
  for (const n of digits) {
    for (const m of digits) {
      const id = `${n}/${m}`;
      if (id === correct) continue;
      misconception[id] = n === d && m === 1 ? "flip" : n !== 1 ? "top" : pieces.length !== d && m === pieces.length ? "pieces" : pieces.length === d && m === d - 1 ? "rest" : "bottom";
    }
  }
  const payload: SignWritePayload = { pieces, on, digits, captions: level === 1 };
  return {
    game: "sign-write",
    payload: { ...payload },
    correctId: correct,
    options: [correct, ...Object.keys(misconception)].map((id) => (id === "bad-words" ? { id, key: "sw.bad-words" } : { id, label: id })),
    prompt: level === 3 ? "signWriteUneven" : "signWrite",
    vars: {},
    misconception,
  };
}
