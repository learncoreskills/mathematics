import { shuffle } from "@learncoreskills/activity-kit";

import { pick, ri, type Ask, type Level } from "./common.js";

/**
 * Fill the Outline: join small shapes until a shore picture is full. Every grid square is cut into four quarter
 * triangles (0 top, 1 right, 2 bottom, 3 left), so squares, rectangles and triangles are all sets of quarters and
 * two different ways of joining them can fill the same space.
 */
export type FillKind = "square" | "tri" | "rect" | "big";
export interface FillPiece { id: string; kind: FillKind; turn: number; colour: number }
/** One quarter triangle: column, row, side. */
export type Quarter = readonly [number, number, number];
export interface Placement { piece: number; turn: number; x: number; y: number }

export const FILL_WORDS = [
  "board", "tray", "shape", "turn", "spot", "column", "row", "nofit", "placed", "taken",
  "square", "tri", "rect", "big",
  "tri0", "tri1", "tri2", "tri3", "big0", "big1", "big2", "big3", "rect0", "rect1",
] as const;
export type FillWord = (typeof FILL_WORDS)[number];

const whole = (x: number, y: number): Quarter[] => [0, 1, 2, 3].map((q) => [x, y, q] as const);
const BASE: Record<FillKind, Quarter[]> = {
  square: whole(0, 0),
  // half a square, square corner bottom left
  tri: [[0, 0, 2], [0, 0, 3]],
  rect: [...whole(0, 0), ...whole(1, 0)],
  // a triangle two squares wide, point up
  big: [[0, 0, 1], [0, 0, 2], [1, 0, 2], [1, 0, 3]],
};
/** How many different ways a shape can lie. */
export const TURNS: Record<FillKind, number> = { square: 1, tri: 4, rect: 2, big: 4 };

/** A quarter as one number (the grid is never wider than 8). */
export const code = ([x, y, q]: Quarter): number => (y * 8 + x) * 4 + q;
export const decode = (n: number): Quarter => [Math.floor(n / 4) % 8, Math.floor(n / 32), n % 4];

function normalise(cells: Quarter[]): Quarter[] {
  const x0 = Math.min(...cells.map((c) => c[0]));
  const y0 = Math.min(...cells.map((c) => c[1]));
  return cells.map(([x, y, q]) => [x - x0, y - y0, q] as const);
}

/** The quarters of a shape after `turn` quarter turns clockwise, pushed to the top left corner. */
export function shapeCells(kind: FillKind, turn: number): Quarter[] {
  let cells = BASE[kind];
  for (let i = 0; i < turn % TURNS[kind]; i++) cells = normalise(cells.map(([x, y, q]) => [-y, x, (q + 1) % 4] as const));
  return cells;
}

/** The quarters a shape covers when its top left corner is at column x, row y. */
export const covered = (kind: FillKind, turn: number, x: number, y: number): number[] =>
  shapeCells(kind, turn).map(([cx, cy, q]) => code([cx + x, cy + y, q]));

/** Every place where a shape lies wholly inside the free quarters. */
export function fits(free: ReadonlySet<number>, kind: FillKind, turn: number): { x: number; y: number }[] {
  const out: { x: number; y: number }[] = [];
  for (let y = 0; y < 8; y++) {
    for (let x = 0; x < 8; x++) {
      const cells = shapeCells(kind, turn);
      if (cells.every(([cx, cy, q]) => cx + x < 8 && free.has(code([cx + x, cy + y, q])))) out.push({ x, y });
    }
  }
  return out;
}

const turnsOf = (p: FillPiece, canTurn: boolean): number[] => (canTurn ? Array.from({ length: TURNS[p.kind] }, (_, i) => i) : [p.turn]);

/** True when some shape still in the tray fits somewhere in the free space. */
export const anyFits = (free: ReadonlySet<number>, pieces: FillPiece[], canTurn: boolean): boolean =>
  pieces.some((p) => turnsOf(p, canTurn).some((t) => fits(free, p.kind, t).length > 0));

/** One way to fill the outline exactly with shapes from the tray, or undefined. */
export function solveFill(target: number[], pieces: FillPiece[], canTurn: boolean): Placement[] | undefined {
  const free = new Set(target);
  const used = new Set<number>();
  const step = (): Placement[] | undefined => {
    if (free.size === 0) return [];
    const first = Math.min(...free);
    for (const [i, p] of pieces.entries()) {
      if (used.has(i)) continue;
      for (const turn of turnsOf(p, canTurn)) {
        for (const { x, y } of fits(free, p.kind, turn)) {
          const cells = covered(p.kind, turn, x, y);
          if (!cells.includes(first)) continue;
          used.add(i);
          for (const c of cells) free.delete(c);
          const rest = step();
          used.delete(i);
          for (const c of cells) free.add(c);
          if (rest) return [{ piece: i, turn, x, y }, ...rest];
        }
      }
    }
    return undefined;
  };
  return step();
}

/** What a screen reader calls a tray shape: its number, its kind and which way it lies. */
export function pieceName(words: Record<string, string>, index: number, kind: FillKind, turn: number): string {
  const way = kind === "square" ? "" : `, ${words[`${kind}${turn % TURNS[kind]}`]}`;
  return `${words["shape"]} ${index + 1}: ${words[kind]}${way}`;
}

type Part = [FillKind, number, number, number];
// tri turns name the square corner: 0 bottom left, 1 top left, 2 top right, 3 bottom right.
export const PICTURES: Record<1 | 2 | 3, Record<string, Part[]>> = {
  1: {
    hut: [["big", 0, 0, 0], ["square", 0, 0, 1], ["square", 0, 1, 1]],
    fish: [["big", 0, 0, 0], ["big", 2, 0, 1], ["big", 3, 2, 0]],
    rock: [["rect", 1, 0, 0], ["tri", 0, 1, 0], ["square", 0, 1, 1]],
  },
  2: {
    boat: [["tri", 0, 1, 0], ["tri", 2, 0, 1], ["square", 0, 1, 1], ["tri", 1, 2, 1]],
    umbrella: [["tri", 3, 0, 0], ["square", 0, 1, 0], ["tri", 0, 2, 0], ["square", 0, 1, 1]],
    kite: [["tri", 3, 0, 0], ["tri", 0, 1, 0], ["tri", 2, 0, 1], ["tri", 1, 1, 1]],
  },
  3: {
    ship: [["tri", 3, 1, 0], ["tri", 0, 2, 0], ["tri", 2, 0, 1], ["rect", 0, 1, 1], ["tri", 1, 3, 1]],
    rocket: [["big", 0, 1, 0], ["rect", 1, 1, 1], ["rect", 1, 2, 1], ["tri", 3, 0, 2], ["tri", 0, 3, 2]],
    bigfish: [["big", 3, 0, 0], ["square", 0, 1, 0], ["square", 0, 1, 1], ["tri", 3, 2, 0], ["tri", 2, 2, 1]],
  },
};

const KINDS: FillKind[] = ["square", "tri", "rect", "big"];

/** The turn of `kind` that looks like these quarters. */
function turnLike(kind: FillKind, cells: Quarter[]): number {
  const key = (list: Quarter[]): string => list.map(code).sort((a, b) => a - b).join(" ");
  const want = key(normalise(cells));
  return Array.from({ length: TURNS[kind] }, (_, i) => i).find((t) => key(shapeCells(kind, t)) === want)!;
}

export function jigFill(rng: Parameters<typeof ri>[0], l: Level): Ask {
  const tier = Math.min(Math.max(l.tier, 1), 3) as 1 | 2 | 3;
  const name = pick(rng, Object.keys(PICTURES[tier]));
  let parts = PICTURES[tier][name]!.map(([kind, turn, x, y]) => ({ kind, turn, cells: covered(kind, turn, x, y).map(decode) }));
  // Half the time the picture looks the other way.
  if (ri(rng, 0, 1) === 1) {
    const width = Math.max(...parts.flatMap((p) => p.cells.map((c) => c[0]))) + 1;
    parts = parts.map((p) => {
      const cells = p.cells.map(([x, y, q]) => [width - 1 - x, y, q === 1 ? 3 : q === 3 ? 1 : q] as Quarter);
      return { kind: p.kind, turn: turnLike(p.kind, cells), cells };
    });
  }
  const target = parts.flatMap((p) => p.cells.map(code)).sort((a, b) => a - b);
  const spare = tier === 3 ? [0, 1].map(() => ({ kind: pick(rng, KINDS), turn: 0 })) : [];
  let tray = shuffle(rng, [...parts.map(({ kind, turn }) => ({ kind, turn })), ...spare]);
  if (tier > 1) {
    const solved = tray;
    tray = tray.map((p) => ({ kind: p.kind, turn: ri(rng, 0, TURNS[p.kind] - 1) }));
    // At least one shape must need turning.
    if (tray.every((p, i) => p.turn === solved[i]!.turn)) {
      const i = tray.findIndex((p) => TURNS[p.kind] > 1);
      tray[i] = { kind: tray[i]!.kind, turn: (tray[i]!.turn + 1) % TURNS[tray[i]!.kind] };
    }
  }
  const pieces: FillPiece[] = tray.map((p, i) => ({ ...p, id: `p${i + 1}`, colour: i % 5 }));

  return {
    game: "jigfill",
    payload: {
      picture: name,
      target,
      pieces,
      canTurn: tier > 1,
      words: Object.fromEntries(FILL_WORDS.map((k) => [k, `§bs.${k}`])),
    },
    correctId: "full",
    options: ["full", "stuck"].map((id) => ({ id, label: `§bs.v.${id}` })),
    prompt: `jigfill.${tier}`,
    vars: { $thing: `bs.the.${name}` },
    title: "geo.jigfill",
    misconception: { stuck: "stuck" },
  };
}
