import { type Rng } from "@learncoreskills/activity-kit";

import { pick, ri, type Ask, type Level } from "./common.js";

// Turtle Pens (counting sides): a sign shows a number, and the child lays straight driftwood sticks from dot to dot to
// close a pen with that many sides round a turtle. Every stick is one side. A stick that goes straight on, crosses
// another or lies on the turtle is refused with a short message. The tiers grow by side count: 3 or 4, then 4 or 5,
// then 5 or 6 (on a wider board).

export type Cell = [number, number];

export type PenVerdict = "pen" | "few" | "many" | "out";

export interface PenBoard {
  /** Dots along one edge of the square board. Dot `i` is at column `i % size`, row `floor(i / size)`. */
  size: number;
  /** The number of sides on the sign. */
  n: number;
  /** The turtle, in the middle of a square of dots (given by its top left dot's column and row). */
  turtle: Cell;
}

const at = (post: number, size: number): Cell => [post % size, Math.floor(post / size)];
const cross = (o: Cell, a: Cell, b: Cell): number => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
const within = (a: Cell, b: Cell, p: Cell): boolean =>
  p[0] >= Math.min(a[0], b[0]) && p[0] <= Math.max(a[0], b[0]) && p[1] >= Math.min(a[1], b[1]) && p[1] <= Math.max(a[1], b[1]);

/** Do the closed segments ab and cd share any point? */
function meet(a: Cell, b: Cell, c: Cell, d: Cell): boolean {
  const d1 = cross(c, d, a);
  const d2 = cross(c, d, b);
  const d3 = cross(a, b, c);
  const d4 = cross(a, b, d);
  if (d1 * d2 < 0 && d3 * d4 < 0) return true;
  return (d1 === 0 && within(c, d, a)) || (d2 === 0 && within(c, d, b)) || (d3 === 0 && within(a, b, c)) || (d4 === 0 && within(a, b, d));
}

/**
 * May a stick go from the last dot of `path` to `next`? It may not cross, touch or lie along another stick. `next` may
 * be the first dot (closing the pen) once there are two sticks.
 */
export function canLay(path: number[], next: number, size: number): boolean {
  const last = path[path.length - 1]!;
  const closing = next === path[0];
  if (next === last || (path.includes(next) && !(closing && path.length >= 3))) return false;
  const a = at(last, size);
  const b = at(next, size);
  for (let i = 0; i + 1 < path.length; i++) {
    const c = at(path[i]!, size);
    const d = at(path[i + 1]!, size);
    const joinsLast = i + 2 === path.length;
    const joinsFirst = closing && i === 0;
    if (joinsLast || joinsFirst) {
      // Neighbour sticks share one dot; they clash only when one folds back over the other.
      const shared = joinsLast ? a : b;
      const mine = joinsLast ? b : a;
      const theirs = joinsLast ? c : d;
      const along = (mine[0] - shared[0]) * (theirs[0] - shared[0]) + (mine[1] - shared[1]) * (theirs[1] - shared[1]);
      if (cross(shared, mine, theirs) === 0 && along > 0) return false;
    } else if (meet(a, b, c, d)) return false;
  }
  return true;
}

/**
 * Would the stick to `next` carry straight on from the stick it joins, leaving no corner? Closing the pen joins two
 * sticks: the last one and the first one. Ask only about sticks that `canLay` allows.
 */
export function straightOn(path: number[], next: number, size: number): boolean {
  if (path.length < 2) return false;
  const last = at(path[path.length - 1]!, size);
  const to = at(next, size);
  if (cross(at(path[path.length - 2]!, size), last, to) === 0) return true;
  return next === path[0] && cross(last, to, at(path[1]!, size)) === 0;
}

const middle = ([x, y]: Cell): Cell => [x + 0.5, y + 0.5];
/** An animal closer than this to a stick (in dot gaps) is under the stick. */
const ROOM = 0.15;

/** Would a stick between these two dots lie on the turtle? */
export function onTurtle(board: PenBoard, from: number, to: number): boolean {
  const p = middle(board.turtle);
  const a = at(from, board.size);
  const b = at(to, board.size);
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const t = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / (dx * dx + dy * dy)));
  return Math.hypot(p[0] - a[0] - t * dx, p[1] - a[1] - t * dy) < ROOM;
}

function inside(p: Cell, poly: Cell[]): boolean {
  let odd = false;
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i]!;
    const b = poly[(i + 1) % poly.length]!;
    if (a[1] > p[1] !== b[1] > p[1] && p[0] < a[0] + ((p[1] - a[1]) / (b[1] - a[1])) * (b[0] - a[0])) odd = !odd;
  }
  return odd;
}

/** Judges a closed pen (the dots in order, the first not repeated). Every stick in it is one side. */
export function judgePen(board: PenBoard, loop: number[]): PenVerdict {
  if (!inside(middle(board.turtle), loop.map((post) => at(post, board.size)))) return "out";
  if (loop.length === board.n) return "pen";
  return loop.length > board.n ? "many" : "few";
}

/** May the whole loop be laid stick by stick, ending on its first dot? */
function layable(board: PenBoard, loop: number[]): boolean {
  return [...loop.slice(1), loop[0]!].every((next, i) => {
    const path = loop.slice(0, i + 1);
    return canLay(path, next, board.size) && !straightOn(path, next, board.size) && !onTurtle(board, path[i]!, next);
  });
}

/** A random pen with `n` sides round the turtle, to show that the sign can be met. */
function solve(rng: Rng, board: PenBoard): number[] {
  const { size, n } = board;
  for (;;) {
    const posts = new Set<number>();
    while (posts.size < n) posts.add(ri(rng, 0, size * size - 1));
    const cells = [...posts].map((p) => at(p, size));
    const cx = cells.reduce((s, c) => s + c[0], 0) / n;
    const cy = cells.reduce((s, c) => s + c[1], 0) / n;
    // Going round the middle in turn gives a loop that rarely crosses itself; the check below drops the rest.
    const angle = (p: number): number => Math.atan2(at(p, size)[1] - cy, at(p, size)[0] - cx);
    const loop = [...posts].sort((p, q) => angle(p) - angle(q));
    if (layable(board, loop) && judgePen(board, loop) === "pen") return loop;
  }
}

/** Squares near the middle, so that many different pens fit round the turtle. */
export const HOMES: Record<number, Cell[]> = {
  4: [[1, 1], [1, 0], [0, 1], [2, 1], [1, 2]],
  5: [[1, 1], [2, 1], [1, 2], [2, 2]],
};

const WORDS = ["sign", "board", "post", "turtle", "between", "and", "done", "laid", "removed", "closed", "clash", "used", "straight", "over", "start"];

export function penSticks(rng: Rng, l: Level): Ask {
  const tier = Math.min(Math.max(l.tier, 1), 3);
  const size = tier === 3 ? 5 : 4;
  // Odd or even thousandths, not the top or bottom half: seeds 1 and 2 both start high, and would show the same sign.
  const n = (tier === 1 ? 3 : tier === 2 ? 4 : 5) + (ri(rng, 0, 999) % 2);
  const board: PenBoard = { size, n, turtle: pick(rng, HOMES[size]!) };
  const verdicts: PenVerdict[] = ["pen", "few", "many", "out"];

  return {
    game: "pensticks",
    payload: { ...board, solution: solve(rng, board), words: Object.fromEntries(WORDS.map((k) => [k, `§pen.${k}`])) },
    correctId: "pen",
    options: verdicts.map((v) => ({ id: v, label: `§pen.v.${v}` })),
    prompt: "pensticks",
    vars: { n },
    title: "geo.pensticks",
    misconception: Object.fromEntries(verdicts.filter((v) => v !== "pen").map((v) => [v, v])),
  };
}
