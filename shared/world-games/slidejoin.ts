import { pick, ri, type Ask, type Level } from "./common.js";

/**
 * Slide Together: the child slides one beach tile against another until a side of each touches, and names the new
 * shape (tiers 1 and 2), or turns and slides the tile to build a named shape (tier 3). The new shape is always worked
 * out from the two outlines, so the name is true for whatever the child builds.
 */
export type Point = readonly [number, number];
export type JoinShape = "square" | "rectangle" | "triangle" | "circle" | "hexagon" | "other";
/** One way to slide: how far the moving tile travels, and which side of the still tile it lands on (0 right, then clockwise in eighths). */
export interface Dock { x: number; y: number; dir: number; shape: JoinShape; outline: Point[] }

export const JOIN_WORDS = [
  "board", "together", "turn", "done", "nofit", "joined", "names",
  "d0", "d1", "d2", "d3", "d4", "d5", "d6", "d7",
] as const;
export type JoinWord = (typeof JOIN_WORDS)[number];

const H = Math.sqrt(3) / 2;
/** Outlines, all listed clockwise on screen. */
export const TILES = {
  square: [[0, 0], [1, 0], [1, 1], [0, 1]],
  plank: [[0, 0], [2, 0], [2, 1], [0, 1]],
  // half a square
  corner: [[0, 0], [1, 1], [0, 1]],
  // half a long rectangle
  wedge: [[0, 0], [2, 1], [0, 1]],
  // half a hexagon
  cup: [[0, 0], [0.5, -H], [1.5, -H], [2, 0]],
  // half a circle
  dome: Array.from({ length: 9 }, (_, i) => [Math.cos(Math.PI * (1 + i / 8)), Math.sin(Math.PI * (1 + i / 8))] as const),
} satisfies Record<string, readonly Point[]>;
type Tile = keyof typeof TILES;

/** Turns an outline clockwise by eighths of a full turn, about the middle of its box. */
export function spin(shape: readonly Point[], eighths: number): Point[] {
  const cos = Math.cos((eighths * Math.PI) / 4);
  const sin = Math.sin((eighths * Math.PI) / 4);
  return centre(shape.map(([x, y]) => [x * cos - y * sin, x * sin + y * cos] as const));
}
/** The outline moved so the middle of its box is at 0,0. */
function centre(shape: readonly Point[]): Point[] {
  const xs = shape.map((p) => p[0]);
  const ys = shape.map((p) => p[1]);
  const cx = (Math.min(...xs) + Math.max(...xs)) / 2;
  const cy = (Math.min(...ys) + Math.max(...ys)) / 2;
  return shape.map(([x, y]) => [x - cx, y - cy] as const);
}

const near = (a: number, b: number): boolean => Math.abs(a - b) < 1e-6;
const gap = (a: Point, b: Point): number => Math.hypot(a[0] - b[0], a[1] - b[1]);

/** What a (convex or joined) outline is called. */
export function shapeName(outline: readonly Point[]): JoinShape {
  const n = outline.length;
  const at = (i: number): Point => outline[(i + n) % n]!;
  const sides = outline.map((p, i) => gap(p, at(i + 1)));
  const mid: Point = [outline.reduce((s, p) => s + p[0], 0) / n, outline.reduce((s, p) => s + p[1], 0) / n];
  const round = outline.every((p) => near(gap(p, mid), gap(outline[0]!, mid)));
  if (n === 3) return "triangle";
  if (n === 4) {
    const square = outline.every((p, i) => near((at(i - 1)[0] - p[0]) * (at(i + 1)[0] - p[0]) + (at(i - 1)[1] - p[1]) * (at(i + 1)[1] - p[1]), 0));
    if (!square) return "other";
    return sides.every((s) => near(s, sides[0]!)) ? "square" : "rectangle";
  }
  if (n === 6 && round && sides.every((s) => near(s, sides[0]!))) return "hexagon";
  return n > 8 && round ? "circle" : "other";
}

/** Drops corners that lie on a straight line. */
function tidy(outline: Point[]): Point[] {
  const n = outline.length;
  return outline.filter((p, i) => {
    const a = outline[(i + n - 1) % n]!;
    const b = outline[(i + 1) % n]!;
    return !near((p[0] - a[0]) * (b[1] - p[1]) - (p[1] - a[1]) * (b[0] - p[0]), 0);
  });
}

/** Every way to slide `b` so that one of its sides lies exactly along a side of `a`, without overlapping. */
export function docks(a: readonly Point[], b: readonly Point[]): Dock[] {
  const out: Dock[] = [];
  a.forEach((a1, i) => {
    const a2 = a[(i + 1) % a.length]!;
    // The little steps round a curve are not sides.
    if (gap(a1, a2) < 0.5) return;
    b.forEach((b1, j) => {
      const b2 = b[(j + 1) % b.length]!;
      const x = a1[0] - b2[0];
      const y = a1[1] - b2[1];
      if (!near(x, a2[0] - b1[0]) || !near(y, a2[1] - b1[1])) return;
      const still = a.map((_, k) => a[(i + 1 + k) % a.length]!);
      const moved = b.slice(2).map((_, k) => b[(j + 2 + k) % b.length]!);
      const outline = tidy([...still, ...moved.map(([px, py]) => [px + x, py + y] as const)]);
      const dir = (Math.round(Math.atan2(-(a2[0] - a1[0]), a2[1] - a1[1]) / (Math.PI / 4)) + 8) % 8;
      out.push({ x, y, dir, shape: shapeName(outline), outline });
    });
  });
  return out;
}

type Recipe = { a: Tile; b: Tile; want: JoinShape };
// Tier 1: the new shape never has the same name as the tiles it is made from.
const UPRIGHT: Recipe[] = [
  { a: "corner", b: "corner", want: "square" },
  { a: "plank", b: "plank", want: "square" },
  { a: "square", b: "square", want: "rectangle" },
  { a: "dome", b: "dome", want: "circle" },
  { a: "cup", b: "cup", want: "hexagon" },
];
// Tier 2: straight sides only, tipped, so the child has to look round the whole outline.
const TILTED: Recipe[] = [
  { a: "corner", b: "corner", want: "square" },
  { a: "plank", b: "plank", want: "square" },
  { a: "square", b: "square", want: "rectangle" },
  { a: "plank", b: "plank", want: "rectangle" },
  { a: "corner", b: "corner", want: "triangle" },
  { a: "cup", b: "cup", want: "hexagon" },
];
export const MAKE: Recipe[] = [
  { a: "plank", b: "plank", want: "square" },
  { a: "corner", b: "corner", want: "square" },
  { a: "corner", b: "corner", want: "triangle" },
  { a: "wedge", b: "wedge", want: "rectangle" },
  { a: "cup", b: "cup", want: "hexagon" },
];

const ALL: JoinShape[] = ["square", "rectangle", "triangle", "circle", "hexagon", "other"];

export function slideJoin(rng: Parameters<typeof ri>[0], l: Level): Ask {
  const tier = Math.min(Math.max(l.tier, 1), 3) as 1 | 2 | 3;
  const pool = tier === 1 ? UPRIGHT : tier === 2 ? TILTED : MAKE;
  // Only names that can be the answer at this tier are offered.
  const names = ALL.filter((id) => pool.some((r) => r.want === id));
  // Each name is equally often the answer, however many ways there are to build it.
  const want = pick(rng, [...new Set(pool.map((r) => r.want))]);
  const recipe = pick(rng, pool.filter((r) => r.want === want));
  // Tier 1 stays upright, tier 2 is tipped onto a slant, tier 3 starts upright and the child turns the tile.
  const tilt = tier === 1 ? 2 * ri(rng, 0, 3) : tier === 2 ? 2 * ri(rng, 0, 3) + 1 : 0;
  const a = spin(TILES[recipe.a], tilt);
  let b = spin(TILES[recipe.b], tilt);
  let turn = 0;
  let slide: Point | undefined;
  if (tier < 3) {
    for (let t = 0; t < 4 && !slide; t++) {
      const turned = spin(b, 2 * t);
      const dock = docks(a, turned).find((d) => d.shape === want);
      if (dock) {
        b = turned;
        slide = [dock.x, dock.y];
      }
    }
  } else turn = ri(rng, 0, 3);

  const options = tier === 3 ? ALL : names;
  return {
    game: "slidejoin",
    payload: {
      a,
      b,
      turn,
      ...(slide ? { slide } : {}),
      colour: ri(rng, 0, 3),
      names: tier === 3 ? [] : names.map((id) => ({ id, label: `§sj.n.${id}` })),
      icons: tier === 1,
      words: Object.fromEntries(JOIN_WORDS.map((k) => [k, `§sj.${k}`])),
    },
    correctId: want,
    options: options.map((id) => ({ id, label: `§sj.n.${id}` })),
    prompt: tier === 3 ? `slidejoin.make.${want}` : `slidejoin.${tier}`,
    vars: {},
    title: "geo.slidejoin",
    misconception: Object.fromEntries(options.filter((id) => id !== want).map((id) => [id, id])),
  };
}
