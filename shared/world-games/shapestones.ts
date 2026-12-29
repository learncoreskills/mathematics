import { shuffle, type Rng } from "@learncoreskills/activity-kit";

import { pick, ri, type Ask, type Level } from "./common.js";
import { OUTLINES, type RopeKind, type RopePiece } from "./shaperopes.js";

// Stepping Stone Trail (matching same shapes): a sign shows a shape and the child hops a frog over a river, landing only
// on stones with that shape. Stones differ from the sign in size and colour, later they are turned and drawn with other
// proportions. The right stones make one connected way across, with side branches that lead nowhere, so the child
// compares every neighbour with the sign and looks ahead. No round holds two names for one shape (square with rectangle
// or diamond).

export interface Stone extends Omit<RopePiece, "id"> {
  id: string;
  row: number;
  col: number;
}

interface Plan {
  cols: number;
  rows: number;
  /** Chance of a sideways step on a row of the way. */
  side: number;
  /** Sideways steps the way has at least. */
  minSide: number;
  /** Stones with the right shape that lead nowhere. */
  dead: number;
  turned: boolean;
  reshaped: boolean;
  kinds: (RopeKind | "four")[];
}

const SIX: Plan["kinds"] = ["circle", "oval", "triangle", "four", "pentagon", "hexagon"];
export const STONE_PLANS: Plan[] = [
  { cols: 3, rows: 4, side: 20, minSide: 0, dead: 0, turned: false, reshaped: false, kinds: ["circle", "triangle", "four", "hexagon"] },
  { cols: 4, rows: 5, side: 35, minSide: 1, dead: 1, turned: true, reshaped: false, kinds: SIX },
  { cols: 4, rows: 6, side: 50, minSide: 2, dead: 2, turned: true, reshaped: true, kinds: SIX },
];

/** The shape each shape is most easily taken for. */
const NEAR: Record<RopeKind, RopeKind> = {
  circle: "oval",
  oval: "circle",
  triangle: "rhombus",
  square: "pentagon",
  rectangle: "rhombus",
  rhombus: "rectangle",
  pentagon: "hexagon",
  hexagon: "pentagon",
};

/** The signs of a round with other proportions: each is drawn in more than one way. */
export const STRETCHABLE: RopeKind[] = ["triangle", "rectangle", "rhombus", "pentagon", "hexagon"];

const SCALES = [0.6, 0.75, 1];
const SIGN_SCALE = 0.9;
export const STONE_COLOURS = [0, 1, 2, 3, 4];

/** Two stones touch: next to each other in a row, or in neighbouring rows at most one place apart. */
export const touches = (a: { row: number; col: number }, b: { row: number; col: number }): boolean =>
  Math.abs(a.row - b.row) <= 1 && Math.abs(a.col - b.col) <= 1 && (a.row !== b.row || a.col !== b.col);

/** The shortest way from the near bank (row 0) to the far bank over stones of one shape; empty when there is none. */
export function stoneRoute(stones: Stone[], target: RopeKind, rows: number): Stone[] {
  const good = stones.filter((s) => s.kind === target);
  const queue: Stone[][] = good.filter((s) => s.row === 0).map((s) => [s]);
  const seen = new Set(queue.map((path) => path[0]!.id));
  for (let i = 0; i < queue.length; i++) {
    const path = queue[i]!;
    const at = path[path.length - 1]!;
    if (at.row === rows - 1) return path;
    for (const next of good) {
      if (seen.has(next.id) || !touches(at, next)) continue;
      seen.add(next.id);
      queue.push([...path, next]);
    }
  }
  return [];
}

type Cell = { row: number; col: number };

/** The cells that carry the right shape: a way across plus its dead ends. Undefined when this roll does not fit. */
function layout(rng: Rng, plan: Plan): Cell[] | undefined {
  const way: Cell[] = [];
  let col = ri(rng, 0, plan.cols - 1);
  let sides = 0;
  for (let row = 0; row < plan.rows; row++) {
    way.push({ row, col });
    if (row === plan.rows - 1) break;
    if (ri(rng, 0, 99) < plan.side) {
      col += col === 0 ? 1 : col === plan.cols - 1 ? -1 : pick(rng, [-1, 1]);
      way.push({ row, col });
      sides++;
    }
    col = Math.min(plan.cols - 1, Math.max(0, col + pick(rng, [-1, 0, 1])));
  }
  if (sides < plan.minSide || new Set(way.map((c) => c.col)).size < 2) return undefined;

  const all = Array.from({ length: plan.rows - 1 }, (_, row) => Array.from({ length: plan.cols }, (__, c) => ({ row, col: c }))).flat();
  const good = [...way];
  const ends: Cell[] = [];
  const deadEnd = (c: Cell): boolean => good.some((g) => touches(c, g)) && !good.some((g) => g.row > c.row && touches(c, g));
  for (const cell of shuffle(rng, all)) {
    if (ends.length === plan.dead) break;
    if (good.some((g) => g.row === cell.row && g.col === cell.col) || !deadEnd(cell)) continue;
    if (good.filter((g) => g.row === cell.row).length >= plan.cols - 1) continue;
    good.push(cell);
    ends.push(cell);
  }
  const fits = ends.length === plan.dead && ends.every(deadEnd);
  const open = Array.from({ length: plan.rows }, (_, row) => good.filter((g) => g.row === row).length).every((n) => n < plan.cols);
  return fits && open ? good : undefined;
}

export function shapeStones(rng: Rng, l: Level): Ask {
  const tier = Math.min(Math.max(l.tier, 1), STONE_PLANS.length);
  const plan = STONE_PLANS[tier - 1]!;
  const four = pick<RopeKind>(rng, plan.reshaped ? ["square", "rectangle", "rhombus"] : ["square", "rectangle"]);
  const pool = plan.kinds.map((k) => (k === "four" ? four : k));
  // Rectangle and diamond may share a round (they are easy to confuse), a square never joins them.
  if (plan.reshaped && four !== "square") pool.push(four === "rectangle" ? "rhombus" : "rectangle");
  // With other proportions in play, the sign is a shape that keeps its name when stretched: a longer circle is an oval,
  // and a longer square is a rectangle.
  const target = pick(rng, plan.reshaped ? pool.filter((k) => STRETCHABLE.includes(k)) : pool);
  const others = pool.filter((k) => k !== target);
  const near = others.includes(NEAR[target]) ? NEAR[target] : undefined;

  let good: Cell[] | undefined;
  for (let i = 0; i < 400 && good === undefined; i++) good = layout(rng, plan);
  // A plain zigzag, for the roll that never fits.
  good ??= Array.from({ length: plan.rows }, (_, row) => ({ row, col: row % 2 }));

  const signColour = pick(rng, STONE_COLOURS);
  const cells = Array.from({ length: plan.rows }, (_, row) => Array.from({ length: plan.cols }, (__, col) => ({ row, col }))).flat();
  const isGood = (c: Cell): boolean => good.some((g) => g.row === c.row && g.col === c.col);
  // Two wrong stones always wear the sign's colour, so crossing by colour fails.
  const bait = new Set(shuffle(rng, cells.filter((c) => !isGood(c))).slice(0, 2).map((c) => `s${c.row}-${c.col}`));

  // The right stones take the sign's drawings in turn along the way, so a stretched round always has stretched ones.
  const drawings = shuffle(rng, plan.reshaped ? OUTLINES[target] : [OUTLINES[target][0]!]);

  const stones: Stone[] = cells.map(({ row, col }) => {
    const id = `s${row}-${col}`;
    const at = good.findIndex((g) => g.row === row && g.col === col);
    const right = at >= 0;
    const kind = right ? target : near !== undefined && tier > 1 && ri(rng, 0, 99) < 45 ? near : pick(rng, others);
    const outline = right ? drawings[at % drawings.length]! : pick(rng, plan.reshaped ? OUTLINES[kind] : [OUTLINES[kind][0]!]);
    const angle = plan.turned && kind !== "circle" ? pick(rng, [0, 30, 60, 105, 150, 195, 240, 300]) : 0;
    const colour = bait.has(id) ? signColour : right || ri(rng, 0, 3) > 0 ? pick(rng, STONE_COLOURS.filter((c) => c !== signColour)) : signColour;
    return { id, row, col, kind, ...outline, angle, scale: pick(rng, SCALES), colour };
  });

  const sign: RopePiece = { id: "sign", kind: target, ...OUTLINES[target][0]!, angle: 0, scale: SIGN_SCALE, colour: signColour };
  const words = Object.fromEntries(
    [
      "how", "sign", "stone", "row", "place", "here", "far", "splash", "bank", "home",
      ...Object.keys(OUTLINES).map((k) => `d.${k}`),
      ...STONE_COLOURS.map((c) => `c.${c}`),
    ].map((k) => [k, `§stone.${k}`]),
  );

  return {
    game: "shapestones",
    payload: { sign, stones, cols: plan.cols, rows: plan.rows, words },
    correctId: "across",
    options: ["across", "colour", "shape"].map((id) => ({ id, label: `§stone.opt.${id}` })),
    prompt: `stones.${tier}`,
    vars: {},
    title: "geo.stones",
    misconception: { colour: "colour", shape: `want_${target}` },
  };
}
