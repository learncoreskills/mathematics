import type { Rng } from "@learncoreskills/activity-kit";

import { pick, type Ask, type Level } from "./common.js";

// House Splitter: a picture made of simple shapes (or a model made of blocks) is drawn with no inside lines. The child
// cuts it from dot to dot into the asked number of pieces and names each one. Every split into that many simple pieces
// is right, so the answer is judged from the geometry, never from one fixed drawing.

export type Point = [number, number];
export type Cut = [Point, Point];
export type PieceName = "square" | "rectangle" | "triangle" | "cube" | "cuboid";
export type SplitVerdict = "right" | "count" | "shape" | "name";
export const SPLIT_VERDICTS: SplitVerdict[] = ["right", "count", "shape", "name"];

interface Figure {
  /** Corners and junctions of the outline, on a unit grid, y going up. */
  outline: Point[];
  pieces: number;
  /** One way to cut it (there may be others). */
  cuts: Cut[];
}

const fig = (outline: Point[], cuts: Cut[]): Figure => ({ outline, cuts, pieces: 0 });
const two = (f: Figure): Figure => ({ ...f, pieces: 2 });
const three = (f: Figure): Figure => ({ ...f, pieces: 3 });

export const SPLIT_FIGURES = {
  // Tier 1: two shapes.
  house: two(fig([[0, 0], [2, 0], [2, 2], [1, 3], [0, 2]], [[[0, 2], [2, 2]]])),
  barn: two(fig([[0, 0], [4, 0], [4, 2], [2, 4], [0, 2]], [[[0, 2], [4, 2]]])),
  signpost: two(fig([[0, 0], [3, 0], [4, 1], [3, 2], [0, 2]], [[[3, 0], [3, 2]]])),
  tallHouse: two(fig([[0, 0], [2, 0], [2, 3], [1, 4], [0, 3]], [[[0, 3], [2, 3]]])),
  flatHouse: two(fig([[0, 0], [4, 0], [4, 1], [2, 1], [2, 2], [0, 2]], [[[2, 0], [2, 1]]])),
  pencil: two(fig([[1, 0], [2, 1], [2, 3], [0, 3], [0, 1]], [[[0, 1], [2, 1]]])),
  step: two(fig([[0, 0], [4, 0], [4, 1], [2, 1], [2, 3], [0, 3]], [[[2, 0], [2, 1]]])),
  // Tier 2: three shapes.
  garage: three(fig([[0, 0], [4, 0], [4, 1], [2, 1], [2, 2], [1, 3], [0, 2]], [[[0, 2], [2, 2]], [[2, 0], [2, 1]]])),
  castle: three(fig([[0, 0], [4, 0], [4, 2], [3, 3], [2, 2], [1, 3], [0, 2]], [[[0, 2], [4, 2]]])),
  boat: three(fig([[1, 0], [3, 0], [4, 1], [3, 1], [1, 1], [0, 1]], [[[1, 0], [1, 1]], [[3, 0], [3, 1]]])),
  chapel: three(fig([[0, 0], [3, 0], [3, 3], [2, 3], [2, 2], [1, 3], [0, 2]], [[[2, 0], [2, 2]], [[0, 2], [2, 2]]])),
  rocket: three(fig([[0, 0], [3, 0], [2, 1], [2, 2], [1, 3], [0, 2]], [[[2, 0], [2, 1]], [[0, 2], [2, 2]]])),
  signPole: three(fig([[0, 0], [1, 0], [1, 2], [2, 2], [3, 3], [2, 4], [0, 4], [0, 2]], [[[0, 2], [1, 2]], [[2, 2], [2, 4]]])),
  terrace: three(fig([[0, 0], [3, 0], [3, 1], [2, 1], [2, 2], [1, 2], [1, 3], [0, 3]], [[[0, 1], [2, 1]], [[0, 2], [1, 2]]])),
  // Tier 3: block models, three blocks. No 2 by 2 face fits inside them, so a block's name is never in doubt.
  arch: three(fig([[0, 0], [1, 0], [1, 1], [2, 1], [2, 0], [3, 0], [3, 1], [3, 2], [0, 2], [0, 1]], [[[0, 1], [1, 1]], [[2, 1], [3, 1]]])),
  stairs: three(fig([[0, 0], [1, 0], [3, 0], [3, 1], [1, 1], [1, 3], [0, 3], [0, 1]], [[[0, 1], [1, 1]], [[1, 0], [1, 1]]])),
  tee: three(fig([[1, 0], [2, 0], [2, 2], [3, 2], [3, 3], [0, 3], [0, 2], [1, 2]], [[[1, 1], [2, 1]], [[1, 2], [2, 2]]])),
  towers: three(fig([[0, 0], [4, 0], [4, 1], [4, 2], [3, 2], [3, 1], [1, 1], [1, 2], [0, 2], [0, 1]], [[[0, 1], [1, 1]], [[3, 1], [4, 1]]])),
  cup: three(fig([[0, 0], [3, 0], [3, 1], [3, 3], [2, 3], [2, 1], [1, 1], [1, 3], [0, 3], [0, 1]], [[[0, 1], [1, 1]], [[2, 1], [3, 1]]])),
  cross: three(fig([[1, 0], [2, 0], [2, 1], [3, 1], [3, 2], [2, 2], [2, 3], [1, 3], [1, 2], [0, 2], [0, 1], [1, 1]], [[[1, 1], [1, 2]], [[2, 1], [2, 2]]])),
  bridge: three(fig([[0, 0], [1, 0], [1, 1], [2, 1], [2, 0], [3, 0], [3, 3], [2, 3], [2, 2], [1, 2], [1, 3], [0, 3]], [[[1, 1], [1, 2]], [[2, 1], [2, 2]]])),
  tallL: three(fig([[0, 0], [1, 0], [2, 0], [2, 1], [1, 1], [1, 4], [0, 4]], [[[1, 0], [1, 1]], [[0, 2], [1, 2]]])),
  zigzag: three(fig([[0, 0], [1, 0], [2, 0], [2, 2], [3, 2], [3, 3], [2, 3], [1, 3], [1, 1], [0, 1]], [[[1, 0], [1, 1]], [[2, 2], [2, 3]]])),
} satisfies Record<string, Figure>;

export type FigureId = keyof typeof SPLIT_FIGURES;

export const SPLIT_TIERS: FigureId[][] = [
  // The order matters: the first draws of seeds 1 and 2 (the first questions reviewed) fall on different slots.
  ["barn", "tallHouse", "pencil", "step", "house", "signpost", "flatHouse"],
  ["castle", "chapel", "rocket", "terrace", "garage", "boat", "signPole"],
  ["arch", "stairs", "towers", "cup", "cross", "tee", "bridge", "tallL", "zigzag"],
];

const EPS = 1e-7;
const same = (a: Point, b: Point): boolean => Math.abs(a[0] - b[0]) < EPS && Math.abs(a[1] - b[1]) < EPS;
const cross = (ax: number, ay: number, bx: number, by: number): number => ax * by - ay * bx;
const keyOf = (p: Point): string => `${Math.round(p[0] * 1000)}:${Math.round(p[1] * 1000)}`;

/** The figure, mirrored left to right when asked, with its cuts. */
export function splitPlan(id: FigureId, flip: boolean): { outline: Point[]; cuts: Cut[]; pieces: number } {
  const f: Figure = SPLIT_FIGURES[id];
  const width = Math.max(...f.outline.map((p) => p[0]));
  const turn = ([x, y]: Point): Point => [flip ? width - x : x, y];
  const outline = f.outline.map(turn);
  // Mirroring reverses the way round; keep the outline counter-clockwise.
  if (flip) outline.reverse();
  return { outline, cuts: f.cuts.map(([a, b]): Cut => [turn(a), turn(b)]), pieces: f.pieces };
}

const edgesOf = (outline: Point[]): Cut[] => outline.map((p, i): Cut => [p, outline[(i + 1) % outline.length]!]);

function onSegment(p: Point, [a, b]: Cut): boolean {
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  if (Math.abs(cross(dx, dy, p[0] - a[0], p[1] - a[1])) > EPS) return false;
  const along = (p[0] - a[0]) * dx + (p[1] - a[1]) * dy;
  return along > -EPS && along < dx * dx + dy * dy + EPS;
}

function inside(p: Point, outline: Point[]): boolean {
  if (edgesOf(outline).some((e) => onSegment(p, e))) return true;
  let within = false;
  for (const [a, b] of edgesOf(outline)) {
    if (a[1] > p[1] !== b[1] > p[1] && p[0] < a[0] + ((p[1] - a[1]) / (b[1] - a[1])) * (b[0] - a[0])) within = !within;
  }
  return within;
}

/** Where two segments meet (their ends included); nothing for parallel ones. */
function meet([a, b]: Cut, [c, d]: Cut): Point | undefined {
  const rx = b[0] - a[0];
  const ry = b[1] - a[1];
  const sx = d[0] - c[0];
  const sy = d[1] - c[1];
  const den = cross(rx, ry, sx, sy);
  if (Math.abs(den) < EPS) return undefined;
  const t = cross(c[0] - a[0], c[1] - a[1], sx, sy) / den;
  const u = cross(c[0] - a[0], c[1] - a[1], rx, ry) / den;
  return t > -EPS && t < 1 + EPS && u > -EPS && u < 1 + EPS ? [a[0] + rx * t, a[1] + ry * t] : undefined;
}

/** The dots a cut can start or end on: every grid point met while walking round the outline. */
export function splitDots(outline: Point[]): Point[] {
  const gcd = (a: number, b: number): number => (b === 0 ? a : gcd(b, a % b));
  const dots = new Map<string, Point>();
  for (const [a, b] of edgesOf(outline)) {
    const steps = gcd(Math.abs(b[0] - a[0]), Math.abs(b[1] - a[1]));
    for (let k = 0; k < steps; k++) {
      const p: Point = [a[0] + ((b[0] - a[0]) * k) / steps, a[1] + ((b[1] - a[1]) * k) / steps];
      dots.set(keyOf(p), p);
    }
  }
  return [...dots.values()].sort((p, q) => q[1] - p[1] || p[0] - q[0]);
}

/** Whether a cut really goes through the figure: not along its edge and never outside it. */
export function cutFits(outline: Point[], [a, b]: Cut): boolean {
  if (same(a, b)) return false;
  // The cut leaves or enters only where it meets the outline, so test the middle of each stretch between such places.
  const stops = [a, b, ...outline.filter((p) => onSegment(p, [a, b]))];
  for (const edge of edgesOf(outline)) {
    const p = meet([a, b], edge);
    if (p) stops.push(p);
  }
  stops.sort((p, q) => Math.hypot(p[0] - a[0], p[1] - a[1]) - Math.hypot(q[0] - a[0], q[1] - a[1]));
  let through = false;
  for (let i = 1; i < stops.length; i++) {
    const p = stops[i - 1]!;
    const q = stops[i]!;
    if (same(p, q)) continue;
    const mid: Point = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2];
    if (!inside(mid, outline)) return false;
    if (!edgesOf(outline).some((e) => onSegment(mid, e))) through = true;
  }
  return through;
}

const area = (poly: Point[]): number => edgesOf(poly).reduce((sum, [a, b]) => sum + cross(a[0], a[1], b[0], b[1]), 0) / 2;

/** The pieces the cuts make, top to bottom then left to right, each as its corner points. */
export function splitPieces(outline: Point[], cuts: Cut[]): Point[][] {
  const lines: Cut[] = [...edgesOf(outline), ...cuts];
  const next = new Map<string, Map<string, Point>>();
  const points = new Map<string, Point>();
  const link = (p: Point, q: Point): void => {
    const from = keyOf(p);
    points.set(from, p);
    if (!next.has(from)) next.set(from, new Map());
    next.get(from)!.set(keyOf(q), q);
  };
  for (const line of lines) {
    const stops: Point[] = [line[0], line[1]];
    for (const other of lines) {
      const p = meet(line, other);
      if (p) stops.push(p);
      for (const end of other) if (onSegment(end, line)) stops.push(end);
    }
    const [a] = line;
    stops.sort((p, q) => Math.hypot(p[0] - a[0], p[1] - a[1]) - Math.hypot(q[0] - a[0], q[1] - a[1]));
    for (let i = 1; i < stops.length; i++) {
      const p = stops[i - 1]!;
      const q = stops[i]!;
      if (keyOf(p) === keyOf(q)) continue;
      link(p, q);
      link(q, p);
    }
  }
  const walked = new Set<string>();
  const pieces: Point[][] = [];
  for (const [start, ends] of next) {
    for (const second of ends.keys()) {
      let from = start;
      let to = second;
      const face: Point[] = [];
      while (!walked.has(`${from}>${to}`)) {
        walked.add(`${from}>${to}`);
        face.push(points.get(from)!);
        const here = points.get(to)!;
        const back = points.get(from)!;
        const came = Math.atan2(back[1] - here[1], back[0] - here[0]);
        // Take the first line clockwise from the way we came: this walks each piece counter-clockwise.
        let best = from;
        let least = Infinity;
        for (const [id, p] of next.get(to)!) {
          const gap = (came - Math.atan2(p[1] - here[1], p[0] - here[0]) + 4 * Math.PI) % (2 * Math.PI);
          const turn = gap < EPS ? 2 * Math.PI : gap;
          if (turn < least) {
            least = turn;
            best = id;
          }
        }
        from = to;
        to = best;
      }
      if (face.length > 2 && area(face) > EPS) pieces.push(face);
    }
  }
  const middle = pieces.map((piece) => ({ piece, at: centre(piece) }));
  middle.sort((p, q) => q.at[1] - p.at[1] || p.at[0] - q.at[0]);
  return middle.map((m) => m.piece);
}

/** The corners of a piece: points where the edge goes straight on are not corners. */
function corners(piece: Point[]): Point[] {
  return piece.filter((p, i) => {
    const a = piece[(i + piece.length - 1) % piece.length]!;
    const b = piece[(i + 1) % piece.length]!;
    return Math.abs(cross(p[0] - a[0], p[1] - a[1], b[0] - p[0], b[1] - p[1])) > EPS;
  });
}

export function centre(piece: Point[]): Point {
  const c = corners(piece);
  return [c.reduce((s, p) => s + p[0], 0) / c.length, c.reduce((s, p) => s + p[1], 0) / c.length];
}

/** The best name of a piece, or nothing when it is not a simple shape (or not a block). */
export function pieceName(piece: Point[], blocks: boolean): PieceName | undefined {
  const c = corners(piece);
  if (c.length === 3) return blocks ? undefined : "triangle";
  if (c.length !== 4) return undefined;
  const sides = c.map((p, i): Point => [c[(i + 1) % 4]![0] - p[0], c[(i + 1) % 4]![1] - p[1]]);
  if (sides.some((s, i) => Math.abs(s[0] * sides[(i + 1) % 4]![0] + s[1] * sides[(i + 1) % 4]![1]) > EPS)) return undefined;
  const lengths = sides.map((s) => Math.hypot(s[0], s[1]));
  const equal = Math.abs(lengths[0]! - lengths[1]!) < EPS;
  if (!blocks) return equal ? "square" : "rectangle";
  // A block is one step deep and its cuts follow the grid: only the one-by-one front is a cube.
  if (sides.some((s) => Math.abs(s[0]) > EPS && Math.abs(s[1]) > EPS)) return undefined;
  return equal && Math.abs(lengths[0]! - 1) < EPS ? "cube" : "cuboid";
}

/** `names` are the child's names for the pieces, in the order of `splitPieces`. */
export function judgeSplit(outline: Point[], cuts: Cut[], names: (PieceName | undefined)[], want: number, blocks: boolean): SplitVerdict {
  const pieces = splitPieces(outline, cuts);
  if (pieces.length !== want) return "count";
  const real = pieces.map((p) => pieceName(p, blocks));
  if (real.some((n) => n === undefined)) return "shape";
  return real.every((n, i) => n === names[i]) ? "right" : "name";
}

export function houseSplitter(rng: Rng, { tier }: Level): Ask {
  const level = Math.min(Math.max(tier, 1), 3) - 1;
  const figure = pick(rng, SPLIT_TIERS[level]!);
  const flip = rng() < 0.5;
  const blocks = level === 2;
  const { outline, pieces } = splitPlan(figure, flip);
  const misconception: Record<string, string> = {};
  const options = SPLIT_VERDICTS.map((id) => {
    // Block models have their own wording for a wrong shape or name.
    if (id !== "right") misconception[id] = blocks && id !== "count" ? `block-${id}` : id;
    return { id, label: `§split.said.${id}` };
  });
  const names: PieceName[] = blocks ? ["cube", "cuboid"] : ["square", "rectangle", "triangle"];
  return {
    game: "splitter",
    payload: {
      figure,
      flip,
      outline,
      // Every point the child can tap: the corners and each grid step along the edges.
      dots: splitDots(outline),
      blocks,
      pieces,
      tint: Math.floor(rng() * 4),
      names: names.map((id) => ({ id, name: blocks ? `§ge.sol.${id}` : `§ge.n.${id}` })),
      words: {
        drawing: blocks ? "§split.model" : "§split.picture",
        dot: "§split.dot",
        piece: "§split.piece",
        names: blocks ? "§split.blockNames" : "§split.shapeNames",
        cutting: "§split.cutting",
        cut: "§split.cut",
        uncut: "§split.uncut",
        no: "§split.no",
        how: "§split.how",
        done: "§split.done",
      },
    },
    correctId: "right",
    options,
    prompt: blocks ? "splitblocks" : "splitter",
    vars: { n: pieces },
    title: "geo.splitter",
    misconception,
  };
}
