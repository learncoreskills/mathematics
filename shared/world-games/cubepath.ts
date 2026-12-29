import { pick, ri, byTier, type Ask, type Level } from "./common.js";
import type { Rng } from "@learncoreskills/activity-kit";

// Cube Path (length in units, Metrovia): the child lays identical cubes along a harbour thing so that they touch, with
// no gap and no overlap, from one end to the other, then tags the path with its number of cubes. All places are counted
// in quarters of a cube from the left of the board, so a cube is CUBE_STEPS wide. A new cube never lands already
// touching: the child has to slide it into place. Tier 1: 3 to 5 cubes, the thing starts at the left of the board, with
// dashed lines at both ends. Tier 2: 5 to 7 cubes, it starts further along, with a line at its start only, so the child
// judges where to stop. Tier 3: 7 to 9 cubes, no lines.

export const CUBE_STEPS = 4;
export const PATH_TAGS = 10;
export const PATH_MAX_CUBES = 12;
export const PATH_THINGS = ["fish", "oar", "rope", "plank", "ladder"] as const;
export type PathThingKey = (typeof PATH_THINGS)[number];
export const PATH_FAULTS = ["overlap", "gap", "start", "short", "past"] as const;

export interface CubePathPuzzle {
  thing: PathThingKey;
  /** Where the thing starts, in quarter cubes. */
  start: number;
  /** Its length in cubes. */
  len: number;
  /** Board width in quarter cubes. */
  board: number;
  /** Where the first cube lands. */
  first: number;
  /** How far from touching each later cube lands (never 0). */
  drops: number[];
}

/** Where the next cube lands, given the places of the cubes already on the board. */
export function landing(placed: readonly number[], p: Pick<CubePathPuzzle, "first" | "drops" | "board">): number {
  if (placed.length === 0) return p.first;
  const at = Math.max(...placed) + CUBE_STEPS + (p.drops[placed.length % p.drops.length] ?? 1);
  return Math.min(p.board - CUBE_STEPS, Math.max(0, at));
}

/** What the child's path and tag are worth: the tag when the path is well laid, else the name of the fault. */
export function judgePath(placed: readonly number[], start: number, len: number, tag: number): string {
  const sorted = [...placed].sort((a, b) => a - b);
  const steps = sorted.slice(1).map((at, i) => at - sorted[i]!);
  if (steps.some((s) => s < CUBE_STEPS)) return "overlap";
  if (steps.some((s) => s > CUBE_STEPS)) return "gap";
  const head = sorted[0];
  if (head === undefined) return "short";
  if (head !== start) return "start";
  const tail = head + sorted.length * CUBE_STEPS;
  const end = start + len * CUBE_STEPS;
  if (tail < end) return "short";
  if (tail > end) return "past";
  return String(tag);
}

export function cubePath(rng: Rng, l: Level): Ask {
  const len = byTier(l.tier, ri(rng, 3, 5), ri(rng, 5, 7), ri(rng, 7, 9));
  const start = byTier(l.tier, 0, ri(rng, 2, 8), ri(rng, 1, 8));
  const thing = pick(rng, [...PATH_THINGS]);
  const first = pick(
    rng,
    [-3, -2, -1, 1, 2, 3].map((d) => start + d).filter((at) => at >= 0),
  );
  const drops = Array.from({ length: PATH_MAX_CUBES }, () => pick(rng, [-2, -1, 1, 2, 3]));
  const puzzle: CubePathPuzzle = { thing, start, len, board: start + len * CUBE_STEPS + 8, first, drops };

  const numbers = Array.from({ length: PATH_TAGS }, (_, i) => String(i + 1));
  const options = [
    ...numbers.map((id) => ({ id, label: id })),
    ...PATH_FAULTS.map((id) => ({ id, label: `§cp.out.${id}` })),
  ];
  const misconception: Record<string, string> = {};
  for (const id of PATH_FAULTS) misconception[id] = id;
  for (const id of numbers) if (Number(id) !== len) misconception[id] = Number(id) > len ? "more" : "less";

  return {
    game: "cubepath",
    payload: {
      ...puzzle,
      name: `§cp.name.${thing}`,
      guides: byTier(l.tier, 2, 1, 0),
      tags: PATH_TAGS,
      words: {
        quay: "§cp.quay",
        rule: "§cp.rule",
        take: "§cp.take",
        cube: "§cp.cube",
        left: "§cp.left",
        right: "§cp.right",
        back: "§cp.back",
        tags: "§cp.tags",
        tag: "§cp.tag",
      },
    },
    correctId: String(len),
    options,
    prompt: `cubepath.${thing}`,
    vars: {},
    title: "mea.cubepath",
    misconception,
  };
}
