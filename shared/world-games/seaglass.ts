import { shuffle } from "@learncoreskills/activity-kit";

import { pick, ri, type Ask, type Level } from "./common.js";
import { code, decode, type Quarter } from "./jigfill.js";

/**
 * Sea Glass Shapes: a shape glows in the sand and the child picks the TWO pieces that join into it. Shapes are sets
 * of quarter triangles (as in jigfill), so any pair that really makes the shape is accepted.
 */
export type GlassKind = "square" | "tri" | "rect" | "roof" | "corner" | "slope" | "para";
export interface GlassPiece { id: string; kind: GlassKind; turn: number; colour: number }
export interface Spot { turn: number; x: number; y: number }
export type Verdict = "fits" | "small" | "big" | "shape";
export const VERDICTS: Verdict[] = ["fits", "small", "big", "shape"];

export const GLASS_WORDS = ["target", "tray", "piece", "turned", "square", "tri", "rect", "roof", "corner", "slope", "para"] as const;
export type GlassWord = (typeof GLASS_WORDS)[number];

const whole = (x: number, y: number): Quarter[] => [0, 1, 2, 3].map((q) => [x, y, q] as const);
const BASE: Record<GlassKind, Quarter[]> = {
  square: whole(0, 0),
  // half a square
  tri: [[0, 0, 2], [0, 0, 3]],
  rect: [...whole(0, 0), ...whole(1, 0)],
  // a triangle two squares wide, point up
  roof: [[0, 0, 1], [0, 0, 2], [1, 0, 2], [1, 0, 3]],
  // half of a two by two square
  corner: [[0, 0, 2], [0, 0, 3], ...whole(0, 1), [1, 1, 2], [1, 1, 3]],
  // a square with a slanting end
  slope: [...whole(0, 0), [1, 0, 2], [1, 0, 3]],
  // a slanted square (parallelogram)
  para: [[0, 0, 1], [0, 0, 2], [1, 0, 0], [1, 0, 3]],
};

function normalise(cells: Quarter[]): Quarter[] {
  const x0 = Math.min(...cells.map((c) => c[0]));
  const y0 = Math.min(...cells.map((c) => c[1]));
  return cells.map(([x, y, q]) => [x - x0, y - y0, q] as const);
}
/** A set of quarters turned clockwise by quarter turns, pushed to the top left corner. */
function turned(cells: Quarter[], turn: number): Quarter[] {
  let out = normalise(cells);
  for (let i = 0; i < turn % 4; i++) out = normalise(out.map(([x, y, q]) => [-y, x, (q + 1) % 4] as const));
  return out;
}
const keyOf = (cells: Quarter[]): string => cells.map(code).sort((a, b) => a - b).join(" ");

export const glassCells = (kind: GlassKind, turn: number): Quarter[] => turned(BASE[kind], turn);

/** Where the two pieces lie when they make the target exactly, or undefined when they cannot. */
export function joinPair(target: number[], a: GlassPiece, b: GlassPiece, canTurn: boolean): [Spot, Spot] | undefined {
  if (BASE[a.kind].length + BASE[b.kind].length !== target.length) return undefined;
  const space = new Set(target);
  const turns = (p: GlassPiece): number[] => (canTurn ? [0, 1, 2, 3] : [p.turn]);
  for (const ta of turns(a)) {
    const first = glassCells(a.kind, ta);
    for (let y = 0; y < 8; y++) {
      for (let x = 0; x < 8; x++) {
        if (!first.every(([cx, cy, q]) => cx + x < 8 && space.has(code([cx + x, cy + y, q])))) continue;
        const used = new Set(first.map(([cx, cy, q]) => code([cx + x, cy + y, q])));
        const rest = target.filter((c) => !used.has(c)).map(decode);
        const want = keyOf(normalise(rest));
        const tb = turns(b).find((t) => keyOf(glassCells(b.kind, t)) === want);
        if (tb !== undefined) {
          return [
            { turn: ta, x, y },
            { turn: tb, x: Math.min(...rest.map((c) => c[0])), y: Math.min(...rest.map((c) => c[1])) },
          ];
        }
      }
    }
  }
  return undefined;
}

/** What two picked pieces do: they make the shape, are too little glass, too much, or the right amount badly shaped. */
export function judgeGlass(target: number[], a: GlassPiece, b: GlassPiece, canTurn: boolean): Verdict {
  const area = BASE[a.kind].length + BASE[b.kind].length;
  if (area < target.length) return "small";
  if (area > target.length) return "big";
  return joinPair(target, a, b, canTurn) ? "fits" : "shape";
}

/** Every pair of tray positions. */
export const pairs = (n: number): [number, number][] =>
  Array.from({ length: n }, (_, i) => Array.from({ length: n - i - 1 }, (_, k) => [i, i + k + 1] as [number, number])).flat();

type Part = [GlassKind, number, number, number];
/** Each shape as the two parts that make it: kind, turn, column, row. */
export const SHAPES: Record<1 | 2 | 3, Record<string, [Part, Part]>> = {
  1: {
    square: [["tri", 0, 0, 0], ["tri", 2, 0, 0]],
    brick: [["square", 0, 0, 0], ["square", 0, 1, 0]],
    roof: [["tri", 3, 0, 0], ["tri", 0, 1, 0]],
    plank: [["square", 0, 0, 0], ["rect", 0, 1, 0]],
    ramp: [["square", 0, 0, 0], ["tri", 0, 1, 0]],
  },
  2: {
    corner: [["roof", 1, 0, 0], ["roof", 0, 0, 1]],
    step: [["corner", 0, 0, 0], ["square", 0, 1, 0]],
    longRamp: [["rect", 0, 0, 0], ["tri", 0, 2, 0]],
    house: [["roof", 0, 0, 0], ["rect", 0, 0, 1]],
  },
  3: {
    boat: [["tri", 3, 0, 0], ["slope", 0, 1, 0]],
    slant: [["slope", 2, 0, 0], ["slope", 0, 2, 0]],
    mountain: [["corner", 3, 0, 0], ["corner", 0, 2, 0]],
    cut: [["slope", 0, 0, 0], ["rect", 0, 0, 1]],
    sail: [["corner", 2, 0, 0], ["corner", 0, 2, 0]],
    dock: [["rect", 1, 0, 0], ["corner", 0, 1, 0]],
  },
};
const POOL: Record<1 | 2 | 3, GlassKind[]> = {
  1: ["square", "tri", "rect", "roof"],
  2: ["square", "tri", "rect", "roof", "corner"],
  3: ["square", "tri", "rect", "roof", "corner", "slope", "para"],
};
const SIZE = { 1: 4, 2: 4, 3: 5 } as const;

export function seaGlass(rng: Parameters<typeof ri>[0], l: Level): Ask {
  const tier = Math.min(Math.max(l.tier, 1), 3) as 1 | 2 | 3;
  const canTurn = tier > 1;
  const name = pick(rng, Object.keys(SHAPES[tier]));
  const parts = SHAPES[tier][name]!;
  const laid = parts.map(([kind, turn, x, y]) => glassCells(kind, turn).map(([cx, cy, q]) => [cx + x, cy + y, q] as const));
  // The whole shape may lie any way round; the two parts turn with it.
  const way = ri(rng, 0, 3);
  const target = turned(laid.flat(), way).map(code).sort((a, b) => a - b);
  const answer = parts.map(([kind, turn]) => ({ kind, turn: (turn + way) % 4 }));

  let tray: { kind: GlassKind; turn: number }[] = [];
  for (let tries = 0; tries < 2000; tries++) {
    const own = answer.map((p) => (canTurn ? { kind: p.kind, turn: ri(rng, 0, 3) } : p));
    const others = Array.from({ length: SIZE[tier] - 2 }, () => ({ kind: pick(rng, POOL[tier]), turn: ri(rng, 0, 3) }));
    tray = shuffle(rng, [...own, ...others]);
    const pieces = tray.map((p, i) => ({ ...p, id: `p${i + 1}`, colour: i }));
    const seen = pairs(pieces.length).map(([i, j]) => judgeGlass(target, pieces[i]!, pieces[j]!, canTurn));
    const good = seen.filter((v) => v === "fits").length;
    // Few right pairs, at least one pair with just enough glass in the wrong shape, and (when pieces turn) a real turn.
    const turnNeeded = !canTurn || !pairs(pieces.length).some(([i, j]) => joinPair(target, pieces[i]!, pieces[j]!, false));
    if (good >= 1 && good <= 2 && seen.includes("shape") && turnNeeded) break;
  }
  const pieces: GlassPiece[] = tray.map((p, i) => ({ ...p, id: `p${i + 1}`, colour: i }));

  return {
    game: "seaglass",
    payload: {
      shape: name,
      target,
      pieces,
      canTurn,
      words: Object.fromEntries(GLASS_WORDS.map((k) => [k, `§sg.${k}`])),
    },
    correctId: "fits",
    options: VERDICTS.map((id) => ({ id, label: `§sg.v.${id}` })),
    prompt: `seaglass.${tier}`,
    vars: {},
    title: "geo.seaglass",
    misconception: { small: "small", big: "big", shape: "shape" },
  };
}
