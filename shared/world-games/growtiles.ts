import type { Rng } from "@learncoreskills/activity-kit";

import { byTier, pick, ri, type Ask, type Level } from "./common.js";

// Growing Staircase (growing shape patterns, Balance Bay): shapes 1, 2 and 3 of a tile staircase are drawn. The child
// builds a later one on an empty board, then says how many tiles each new shape adds. Tier 1: adds 1 or 2, build
// shape 4, the new tiles are marked. Tier 2: adds 2, 3 or 4, build shape 4, no marks. Tier 3: adds 1, 2 or 3, build
// shape 5 (shape 4 is hidden, so the growth is used twice). It may be built anywhere on the board.

export type Tile = [x: number, y: number];

export const BOARD = 7;

// Every shape is a staircase. `one` and `wide` are a single flight; `twin`, `uneven` and `both` are two flights that
// share their first tile.
export type GrowShape = "one" | "wide" | "twin" | "uneven" | "both";

/** Tiles each flight gains per step: [to one side, to the other side]. */
const FLIGHTS: Record<GrowShape, [number, number]> = { one: [1, 0], wide: [2, 0], twin: [1, 1], uneven: [2, 1], both: [2, 2] };

const POOLS: Record<1 | 2 | 3, Partial<Record<number, GrowShape[]>>> = {
  1: { 1: ["one"], 2: ["wide"] },
  2: { 2: ["wide", "twin"], 3: ["uneven"], 4: ["both"] },
  3: { 1: ["one"], 2: ["wide", "twin"], 3: ["uneven"] },
};

/** A flight of stairs: one tile across, one up, one across, and so on, `length` tiles after the first. */
const flight = (length: number): Tile[] => Array.from({ length }, (_, i): Tile => [Math.ceil((i + 1) / 2), Math.floor((i + 1) / 2)]);

/** The shape after `m` growths from its first tile; the second flight goes the other way. */
function grown(shape: GrowShape, m: number): Tile[] {
  const [a, b] = FLIGHTS[shape];
  return [[0, 0], ...flight(a * m), ...flight(b * m).map(([x, y]): Tile => [-x, y])];
}

/** How many tiles a flight may already have at step 1, so that the step to build still fits the board. */
function startOf(rng: Rng, shape: GrowShape, step: number): number {
  if (shape === "one" || shape === "wide" || shape === "twin") return ri(rng, 1, 2);
  if (shape === "uneven") return step === 4 ? ri(rng, 0, 1) : 0;
  return 0;
}

const shift = (tiles: Tile[], from: Tile[]): Tile[] => {
  const x0 = Math.min(...from.map((t) => t[0]));
  const y0 = Math.min(...from.map((t) => t[1]));
  return tiles.map(([x, y]): Tile => [x - x0, y - y0]);
};

/** The same text for the same shape wherever it sits on the board. */
export function shapeText(tiles: Tile[]): string {
  if (tiles.length === 0) return "";
  return shift(tiles, tiles)
    .map(([x, y]) => `${x}-${y}`)
    .sort()
    .join(".");
}

export interface GrowRound {
  /** Steps 1, 2 and 3, placed in one shared frame. */
  figures: Tile[][];
  /** The step before the one to build, and the one to build. */
  before: Tile[];
  target: Tile[];
  /** The step number to build. */
  step: number;
  /** Tiles added at each step. */
  add: number;
}

/** `right`, or the name of the slip in the built tiles or the said number. */
export function judgeGrow(round: GrowRound, built: Tile[], said: number): string {
  const key = shapeText(built);
  if (key === shapeText(round.target)) return said === round.add ? "right" : "rule";
  if (key === shapeText(round.figures[2]!)) return "copied";
  if (round.step > 4 && key === shapeText(round.before)) return "short";
  if (built.length < round.target.length) return "few";
  return built.length > round.target.length ? "many" : "place";
}

export function growTiles(rng: Rng, l: Level): Ask {
  const tier = byTier(l.tier, 1, 2, 3) as 1 | 2 | 3;
  const pool = POOLS[tier];
  const add = Number(pick(rng, Object.keys(pool)));
  const shape = pick(rng, pool[add]!);
  const step = tier === 3 ? 5 : 4;
  const start = startOf(rng, shape, step);
  const flipX = ri(rng, 0, 1) === 1;
  // A single flight may start by going up instead of across; two flights may climb to a top or out of a dip.
  const turn = ri(rng, 0, 1) === 1;
  const single = FLIGHTS[shape][1] === 0;
  const at = (n: number): Tile[] =>
    grown(shape, n - 1 + start).map(([x, y]): Tile => {
      const [u, v] = single ? (turn ? [y, x] : [x, y]) : [x, turn ? -y : y];
      return [flipX ? -u : u, v];
    });
  const three = at(3);
  const round: GrowRound = {
    figures: [1, 2, 3].map((n) => shift(at(n), three)),
    before: shift(at(step - 1), at(step - 1)),
    target: shift(at(step), at(step)),
    step,
    add,
  };
  const slips = ["copied", ...(step > 4 ? ["short"] : []), "few", "many", "place", "rule"];
  return {
    game: "growtiles",
    payload: {
      ...round,
      mark: tier === 1,
      board: BOARD,
      words: {
        step: "§gt.step",
        build: "§gt.build",
        adds: "§gt.adds",
        tiles: "§gt.tiles",
        row: "§gt.row",
        col: "§gt.col",
        hidden: "§gt.hidden",
      },
    },
    correctId: "right",
    options: ["right", ...slips].map((id) => ({ id, label: `§gt.o.${id}` })),
    prompt: "growTiles",
    vars: { n: step },
    title: "alg.growtiles",
    misconception: Object.fromEntries(slips.map((s) => [s, s])),
  };
}
