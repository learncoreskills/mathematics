import { shuffle, type Rng } from "@learncoreskills/activity-kit";

import { pick, ri, type Ask, type Level } from "./common.js";

// Puzzle Try Again (keep trying another way, Puzzleton): a puzzle piece did not fit a hole. The child changes something
// (another hole, a quarter turn, a flip) and tries until it clicks in. Trying a way that already failed, again and again,
// is the slip.
// Cases. Tier 1: another hole (no turning) / turn the piece (one hole). Tier 2: turn it, and it fits where it first
// failed / somewhere else (the other holes are mirror images, so turning never fits them). Tier 3: flip it too, in the
// first hole / in another one (the other holes are look-alike shapes).
// An answer is `hole:shape`, the hole tapped and the shape the piece had then.

export type Cell = [number, number];
export type Shape = Cell[];
export type FitCase = "spot" | "turn" | "stay" | "move" | "flipstay" | "flipmove";

/** Moves a shape to the top-left corner and lists its squares in reading order. */
export function settle(shape: readonly Cell[]): Shape {
  const top = Math.min(...shape.map((c) => c[0]));
  const left = Math.min(...shape.map((c) => c[1]));
  return shape.map(([r, c]): Cell => [r - top, c - left]).sort((a, b) => a[0] - b[0] || a[1] - b[1]);
}

export const shapeKey = (shape: readonly Cell[]): string =>
  settle(shape)
    .map(([r, c]) => `${String(r)}${String(c)}`)
    .join(".");

/** A quarter turn clockwise. */
export const turnShape = (shape: readonly Cell[]): Shape => settle(shape.map(([r, c]): Cell => [c, -r]));
/** A flip, left to right. */
export const flipShape = (shape: readonly Cell[]): Shape => settle(shape.map(([r, c]): Cell => [r, -c]));

export const turned = (shape: readonly Cell[], times: number): Shape => {
  let out = settle(shape);
  for (let i = 0; i < times; i++) out = turnShape(out);
  return out;
};

/** The eight ways to lay a shape: four turns, then four turns of its flip. */
export const allWays = (shape: readonly Cell[]): Shape[] => [0, 1, 2, 3].map((k) => turned(shape, k)).concat([0, 1, 2, 3].map((k) => turned(flipShape(shape), k)));

/** Pieces with no symmetry, so all eight ways look different. */
export const PIECES: readonly Shape[] = [
  [[0, 0], [1, 0], [2, 0], [2, 1]],
  [[0, 0], [1, 0], [2, 0], [3, 0], [3, 1]],
  [[0, 0], [0, 1], [1, 0], [1, 1], [2, 0]],
  [[0, 1], [0, 2], [1, 0], [1, 1], [2, 1]],
];

const beside = ([a, b]: Cell, [r, c]: Cell): boolean => Math.abs(a - r) + Math.abs(b - c) === 1;

function joined(shape: readonly Cell[]): boolean {
  const seen: Cell[] = [shape[0]!];
  for (let i = 0; i < seen.length; i++) {
    for (const cell of shape) if (beside(seen[i]!, cell) && !seen.includes(cell)) seen.push(cell);
  }
  return seen.length === shape.length;
}

/** Shapes one moved square away from `shape` that the piece can never fill, however it is turned or flipped. */
export function lookAlikes(shape: readonly Cell[], piece: readonly Cell[]): Shape[] {
  const banned = new Set(allWays(piece).map(shapeKey));
  const out = new Map<string, Shape>();
  shape.forEach((gone, i) => {
    const rest = shape.filter((_, k) => k !== i);
    for (const [r, c] of rest) {
      for (const add of [[r - 1, c], [r + 1, c], [r, c - 1], [r, c + 1]] as Cell[]) {
        if ([...rest, gone].some(([a, b]) => a === add[0] && b === add[1])) continue;
        const next = settle([...rest, add]);
        if (next.some(([a, b]) => a > 3 || b > 3) || !joined(next) || banned.has(shapeKey(next))) continue;
        out.set(shapeKey(next), next);
      }
    }
  });
  return [...out.values()];
}

export const FIT_CASES: Record<1 | 2 | 3, readonly [FitCase, FitCase]> = {
  1: ["spot", "turn"],
  2: ["stay", "move"],
  3: ["flipstay", "flipmove"],
};

export function wontFit(rng: Rng, l: Level): Ask {
  const tier = l.tier <= 1 ? 1 : l.tier === 2 ? 2 : 3;
  // Nearby seeds start alike, and each tier reads its own stretch of the stream.
  for (let skip = 0; skip < 7 + (tier - 1) * 41; skip++) rng();
  const kind = pick(rng, FIT_CASES[tier]);
  const base = pick(rng, PIECES);
  const start = pick(rng, allWays(base));

  let right: Shape;
  let others: Shape[] = [];
  if (kind === "spot") {
    right = start;
    others = shuffle(rng, allWays(start).filter((s) => shapeKey(s) !== shapeKey(start))).slice(0, 3);
  } else if (kind === "turn") {
    right = turned(start, ri(rng, 1, 3));
  } else if (kind === "stay" || kind === "move") {
    right = turned(start, ri(rng, 1, 3));
    others = shuffle(rng, [0, 1, 2, 3]).slice(0, 2).map((k) => turned(flipShape(start), k));
  } else {
    right = turned(flipShape(start), ri(rng, 0, 3));
    others = shuffle(rng, lookAlikes(right, start)).slice(0, 2);
  }

  const holes = shuffle(rng, [right, ...others]);
  const answerAt = holes.indexOf(right);
  const wrongAt = holes.map((_, i) => i).filter((i) => i !== answerAt);
  // The hole the piece has already failed in.
  const first = kind === "spot" || kind === "move" || kind === "flipmove" ? pick(rng, wrongAt) : answerAt;
  const correctId = `${String(answerAt)}:${shapeKey(right)}`;
  const group = tier === 3 ? "flip" : tier === 2 ? "both" : kind;

  return {
    game: "wontfit",
    payload: {
      case: kind,
      start,
      holes,
      first,
      turn: kind !== "spot",
      flip: tier === 3,
      words: {
        piece: "§wf.piece",
        hole: "§wf.hole",
        turn: "§wf.turn",
        flip: "§wf.flip",
        tried: "§wf.tried",
        no: "§wf.no",
        again: "§wf.again",
        yes: "§wf.yes",
      },
    },
    correctId,
    options: [
      { id: correctId, label: correctId },
      { id: "same", label: "same" },
    ],
    prompt: `wontfit.${group}`,
    vars: {},
    title: "psr.wontfit",
    misconception: { same: "same" },
  };
}
