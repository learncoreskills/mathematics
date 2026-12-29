import { shuffle, type Rng } from "@learncoreskills/activity-kit";

import { pick, ri, type Ask, type Level } from "./common.js";

// Corner Pop (corners, sides and curves): balloons are tied to spots on the edge of a shape. The child pops only the
// ones tied to corners, or none when the shape has no corner. Whether a spot is a corner is worked out from the
// outline itself: the edge must change direction all at once there.
// Tier 1: simple upright shapes. Tier 2: turned shapes, many corners, some pointing inwards.
// Tier 3: sharp corners beside round bends and curved edges on the same shape.

export type Point = [number, number];

/** One piece of an outline: straight from `a` to `b`, or curved with the two control points `c`. */
export interface Edge {
  a: Point;
  b: Point;
  c?: [Point, Point];
}

export type SpotKind = "corner" | "side" | "curve";

export interface Spot {
  id: string;
  kind: SpotKind;
  /** The knot on the edge, and the middle of the balloon, on a 100 by 100 board. */
  x: number;
  y: number;
  bx: number;
  by: number;
  colour: number;
}

export type BalloonVerdict = "corners" | "curve" | "side" | "missed";

/** How far a balloon floats from its knot, and how far apart two balloons must stay (48px buttons). */
const STRING = 11;
export const APART = 16;
export const CLEAR = 7;

const line = (a: Point, b: Point): Edge => ({ a, b });
const poly = (...p: Point[]): Edge[] => p.map((a, i) => line(a, p[(i + 1) % p.length]!));
/** A quarter round from `a` to `b`, bulging towards `e`, the corner of the box round it. */
function bend(a: Point, e: Point, b: Point): Edge {
  const k = 0.5523;
  const toward = (p: Point): Point => [p[0] + k * (e[0] - p[0]), p[1] + k * (e[1] - p[1])];
  return { a, b, c: [toward(a), toward(b)] };
}
const curve = (a: Point, c1: Point, c2: Point, b: Point): Edge => ({ a, b, c: [c1, c2] });
const oval = (rx: number, ry: number): Edge[] => [
  bend([0, -ry], [rx, -ry], [rx, 0]),
  bend([rx, 0], [rx, ry], [0, ry]),
  bend([0, ry], [-rx, ry], [-rx, 0]),
  bend([-rx, 0], [-rx, -ry], [0, -ry]),
];
const regular = (n: number, r: number): Edge[] =>
  poly(...Array.from({ length: n }, (_, i): Point => [r * Math.sin((2 * Math.PI * i) / n), -r * Math.cos((2 * Math.PI * i) / n)]));

export const SHAPES: Record<string, Edge[]> = {
  triangle: poly([0, -21], [24, 19], [-24, 19]),
  square: poly([-20, -20], [20, -20], [20, 20], [-20, 20]),
  rectangle: poly([-26, -15], [26, -15], [26, 15], [-26, 15]),
  circle: oval(24, 24),
  oval: oval(29, 18),
  pentagon: regular(5, 28),
  hexagon: regular(6, 28),
  trapezoid: poly([-13, -17], [13, -17], [26, 17], [-26, 17]),
  semicircle: [line([-26, 13], [26, 13]), bend([26, 13], [26, -13], [0, -13]), bend([0, -13], [-26, -13], [-26, 13])],
  quarter: [line([-21, -21], [-21, 21]), line([-21, 21], [21, 21]), bend([21, 21], [21, -21], [-21, -21])],
  drop: [curve([0, -28], [4, -18], [18, -4], [18, 10]), bend([18, 10], [18, 28], [0, 28]), bend([0, 28], [-18, 28], [-18, 10]), curve([-18, 10], [-18, -4], [-4, -18], [0, -28])],
  leaf: [curve([-28, 0], [-12, -22], [12, -22], [28, 0]), curve([28, 0], [12, 22], [-12, 22], [-28, 0])],
  arch: [line([-18, 24], [18, 24]), line([18, 24], [18, -6]), bend([18, -6], [18, -24], [0, -24]), bend([0, -24], [-18, -24], [-18, -6]), line([-18, -6], [-18, 24])],
  stadium: [line([-13, -17], [13, -17]), bend([13, -17], [30, -17], [30, 0]), bend([30, 0], [30, 17], [13, 17]), line([13, 17], [-13, 17]), bend([-13, 17], [-30, 17], [-30, 0]), bend([-30, 0], [-30, -17], [-13, -17])],
  dshape: [line([-18, -24], [-4, -24]), bend([-4, -24], [22, -24], [22, 0]), bend([22, 0], [22, 24], [-4, 24]), line([-4, 24], [-18, 24]), line([-18, 24], [-18, -24])],
  // A square with one, or two, big round bends beside its sharp corners.
  oneRound: [line([-22, -22], [0, -22]), bend([0, -22], [22, -22], [22, 0]), line([22, 0], [22, 22]), line([22, 22], [-22, 22]), line([-22, 22], [-22, -22])],
  twoRound: [
    line([-22, -22], [2, -22]), bend([2, -22], [22, -22], [22, -2]), line([22, -2], [22, 22]),
    line([22, 22], [-2, 22]), bend([-2, 22], [-22, 22], [-22, 2]), line([-22, 2], [-22, -22]),
  ],
  // A square with a round bite out of one corner.
  // The bite is big enough for a balloon on its curve to stay clear of the two corners at its ends.
  bite: [line([-21, -21], [-3, -21]), bend([-3, -21], [-3, 3], [21, 3]), line([21, 3], [21, 21]), line([21, 21], [-21, 21]), line([-21, 21], [-21, -21])],
  heart: [curve([0, -12], [14, -32], [38, -6], [0, 26]), curve([0, 26], [-38, -6], [-14, -32], [0, -12])],
  ell: poly([-22, -22], [2, -22], [2, -2], [22, -2], [22, 22], [-22, 22]),
  arrow: poly([-26, -8], [2, -8], [2, -22], [26, 0], [2, 22], [2, 8], [-26, 8]),
  house: poly([-20, -4], [0, -24], [20, -4], [20, 22], [-20, 22]),
};

export const TIER_SHAPES: Record<number, string[]> = {
  1: ["triangle", "square", "rectangle", "semicircle", "circle", "oval"],
  2: ["pentagon", "hexagon", "trapezoid", "house", "ell", "arrow", "semicircle", "drop", "leaf", "circle"],
  // Sharp corners beside curves. Only the stadium has no corner, so it stays a rare round.
  3: ["semicircle", "quarter", "dshape", "leaf", "stadium", "oneRound", "twoRound", "bite", "arch", "heart"],
};

function along(e: Edge, t: number): Point {
  const u = 1 - t;
  const mix = (i: 0 | 1): number =>
    e.c ? u * u * u * e.a[i] + 3 * u * u * t * e.c[0][i] + 3 * u * t * t * e.c[1][i] + t * t * t * e.b[i] : u * e.a[i] + t * e.b[i];
  return [mix(0), mix(1)];
}

const unit = (x: number, y: number): Point => {
  const d = Math.hypot(x, y) || 1;
  return [x / d, y / d];
};
/** The direction of travel along an edge at `t`. */
function heading(e: Edge, t: number): Point {
  const p = along(e, Math.max(0, t - 0.001));
  const q = along(e, Math.min(1, t + 0.001));
  return unit(q[0] - p[0], q[1] - p[1]);
}

/** Points all round an outline. */
export const trace = (edges: Edge[]): Point[] => edges.flatMap((e) => Array.from({ length: 40 }, (_, i) => along(e, i / 40)));

function inside([x, y]: Point, ring: Point[]): boolean {
  let odd = false;
  for (let i = 0; i < ring.length; i++) {
    const a = ring[i]!;
    const b = ring[(i + 1) % ring.length]!;
    if (a[1] > y !== b[1] > y && x < a[0] + ((y - a[1]) / (b[1] - a[1])) * (b[0] - a[0])) odd = !odd;
  }
  return odd;
}

/** The outline centred on the board and turned by `angle` degrees. */
export function place(shape: Edge[], angle: number): Edge[] {
  const ring = trace(shape);
  const mid = ([0, 1] as const).map((i) => (Math.min(...ring.map((p) => p[i])) + Math.max(...ring.map((p) => p[i]))) / 2);
  const cos = Math.cos((angle * Math.PI) / 180);
  const sin = Math.sin((angle * Math.PI) / 180);
  const move = (p: Point): Point => {
    const x = p[0] - mid[0]!;
    const y = p[1] - mid[1]!;
    return [50 + x * cos - y * sin, 50 + x * sin + y * cos];
  };
  return shape.map((e) => ({ a: move(e.a), b: move(e.b), ...(e.c && { c: [move(e.c[0]), move(e.c[1])] as [Point, Point] }) }));
}

type Candidate = Omit<Spot, "id" | "colour">;

/**
 * Every spot a balloon could be tied to: the middle of each edge, each corner, and each smooth join inside a curve.
 * Where a straight edge runs smoothly into a curve is left out: a child cannot say which of the two that spot is on.
 */
export function spotsOf(edges: Edge[]): Candidate[] {
  const ring = trace(edges);
  const tie = (at: Point, away: Point, kind: SpotKind): Candidate => {
    let [dx, dy] = unit(away[0], away[1]);
    if (inside([at[0] + dx, at[1] + dy], ring)) [dx, dy] = [-dx, -dy];
    return { kind, x: at[0], y: at[1], bx: at[0] + STRING * dx, by: at[1] + STRING * dy };
  };
  return edges.flatMap((e, i) => {
    const before = edges[(i + edges.length - 1) % edges.length]!;
    const into = heading(before, 1);
    const out = heading(e, 0);
    // A corner is where the direction jumps (more than about 10 degrees); a smooth join carries on the same way.
    const sharp = into[0] * out[0] + into[1] * out[1] < 0.985;
    const mid = heading(e, 0.5);
    const middle = tie(along(e, 0.5), [mid[1], -mid[0]], e.c ? "curve" : "side");
    if (sharp) return [tie(e.a, [into[0] - out[0], into[1] - out[1]], "corner"), middle];
    return e.c && before.c ? [tie(e.a, [out[1], -out[0]], "curve"), middle] : [middle];
  });
}

const fits = (s: Candidate, ring: Point[], placed: Candidate[]): boolean =>
  Math.min(s.bx, s.by) >= CLEAR &&
  Math.max(s.bx, s.by) <= 100 - CLEAR &&
  ring.every((p) => Math.hypot(p[0] - s.bx, p[1] - s.by) >= CLEAR) &&
  placed.every((o) => Math.hypot(o.bx - s.bx, o.by - s.by) >= APART);

/** A balloon on every corner and `extra` more elsewhere, round bends first; undefined when they do not fit. */
export function layout(rng: Rng, edges: Edge[], extra: number): Candidate[] | undefined {
  const ring = trace(edges);
  const all = spotsOf(edges);
  const placed: Candidate[] = [];
  for (const s of all.filter((c) => c.kind === "corner")) {
    if (!fits(s, ring, placed)) return undefined;
    placed.push(s);
  }
  const corners = placed.length;
  const rest = shuffle(rng, all.filter((c) => c.kind !== "corner"));
  // At least one straight side and one round bend, where the shape has them, so that both get tested.
  for (const kind of ["curve", "side"] as const) {
    const s = rest.find((c) => c.kind === kind && fits(c, ring, placed));
    if (s) placed.push(s);
  }
  // A spot already used is too close to itself, so it is not taken twice.
  for (const s of rest) {
    if (placed.length - corners < extra && fits(s, ring, placed)) placed.push(s);
  }
  return placed.length - corners >= 2 ? placed : undefined;
}

/** Judges the popped balloons: every corner and nothing else is right. */
export function judgeBalloons(spots: Pick<Spot, "id" | "kind">[], popped: string[]): BalloonVerdict {
  const hit = spots.filter((s) => popped.includes(s.id));
  if (hit.some((s) => s.kind === "curve")) return "curve";
  if (hit.some((s) => s.kind === "side")) return "side";
  return spots.every((s) => s.kind !== "corner" || popped.includes(s.id)) ? "corners" : "missed";
}

const round = (v: number): number => Math.round(v * 10) / 10;
const xy = (p: Point): string => `${round(p[0])} ${round(p[1])}`;
const pathOf = (edges: Edge[]): string =>
  `M${xy(edges[0]!.a)} ${edges.map((e) => (e.c ? `C${xy(e.c[0])} ${xy(e.c[1])} ${xy(e.b)}` : `L${xy(e.b)}`)).join(" ")}Z`;

const WORDS = ["board", "balloon", "popped", "back", "count", "done"];

export function cornerBalloons(rng: Rng, l: Level): Ask {
  const tier = Math.min(Math.max(l.tier, 1), 3);
  const names = TIER_SHAPES[tier]!;
  // Not `pick`: seeds 1 and 2 both start high, and would show the same shape.
  const shape = names[ri(rng, 0, 9999) % names.length]!;
  const extra = ri(rng, tier === 3 ? 3 : 2, tier === 1 ? 3 : 4);
  let edges: Edge[];
  let found: Candidate[] | undefined;
  do {
    edges = place(SHAPES[shape]!, tier === 1 ? 0 : pick(rng, [30, 45, 60, 120, 135, 150, 180, 210, 225, 300, 315, 330]));
    found = layout(rng, edges, extra);
  } while (!found);
  // Numbered round the board, so that the number says nothing about the spot.
  const spots: Spot[] = [...found]
    .sort((a, b) => Math.atan2(a.by - 50, a.bx - 50) - Math.atan2(b.by - 50, b.bx - 50))
    .map((s, i) => ({ id: `b${i + 1}`, kind: s.kind, x: round(s.x), y: round(s.y), bx: round(s.bx), by: round(s.by), colour: ri(rng, 0, 4) }));
  const verdicts: BalloonVerdict[] = ["corners", "side", "curve", "missed"];

  return {
    game: "balloons",
    payload: { shape, path: pathOf(edges), spots, words: Object.fromEntries(WORDS.map((k) => [k, `§bal.${k}`])) },
    correctId: "corners",
    options: verdicts.map((v) => ({ id: v, label: `§bal.v.${v}` })),
    prompt: "balloons",
    vars: {},
    title: "geo.balloons",
    misconception: Object.fromEntries(verdicts.filter((v) => v !== "corners").map((v) => [v, v])),
  };
}
