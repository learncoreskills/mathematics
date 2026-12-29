import { type Rng } from "@learncoreskills/activity-kit";

import { pick, ri, type Ask, type Level } from "./common.js";

// Crab Walk (counting sides): the child walks a crab round a shape drawn in the sand, one side at a time, from a flag back
// to the flag, then says how many sides there are. No number shows on the way, so the child has to count. Tier 1: simple
// upright shapes whose walked sides stay painted. Tier 2: turned shapes with long and short sides. Tier 3: bent-in shapes
// whose paint washes away, so the count is kept in the head.

export type Point = [number, number];

export const WALK_SHAPES: Record<number, Record<number, Point[][]>> = {
  1: {
    3: [
      [[0, -38], [42, 34], [-42, 34]],
      [[-38, -38], [38, 38], [-38, 38]],
    ],
    4: [
      [[-36, -36], [36, -36], [36, 36], [-36, 36]],
      [[-44, -28], [44, -28], [44, 28], [-44, 28]],
    ],
    5: [
      [[-32, 38], [-32, -8], [0, -40], [32, -8], [32, 38]],
      [[0, -42], [40, -13], [25, 34], [-25, 34], [-40, -13]],
    ],
  },
  2: {
    // In every shape here the longest side is at least twice the shortest.
    3: [
      [[-48, 14], [48, 14], [-30, -24]],
      [[-22, -44], [22, -44], [0, 48]],
    ],
    4: [
      [[-48, 16], [48, 16], [16, -20], [-16, -20]],
      [[-48, -12], [48, -16], [44, 20], [-46, 10]],
    ],
    5: [
      [[-44, 24], [44, 24], [44, 0], [6, -40], [-44, 0]],
      [[-48, -14], [-24, -34], [48, -6], [20, 34], [-30, 26]],
    ],
    6: [
      [[-46, -4], [-28, -24], [38, -24], [46, -2], [12, 30], [-34, 22]],
      [[-48, -10], [-28, -30], [48, -10], [40, 12], [12, 30], [-44, 18]],
    ],
  },
  3: {
    4: [
      [[0, -42], [36, 36], [0, 10], [-36, 36]],
      [[-42, -34], [44, 0], [-42, 34], [-12, 0]],
    ],
    5: [
      [[-38, -36], [0, -2], [38, -36], [38, 36], [-38, 36]],
      [[-40, 36], [-32, -36], [2, -2], [40, -32], [32, 36]],
    ],
    6: [
      [[-36, -40], [-2, -40], [-2, 6], [40, 6], [40, 40], [-36, 40]],
      [[-40, -34], [0, -12], [40, -34], [40, 34], [0, 12], [-40, 34]],
    ],
    7: [
      [[-44, -15], [2, -15], [2, -40], [44, 0], [2, 40], [2, 15], [-44, 15]],
      [[-40, 36], [-40, -34], [-18, -4], [0, -40], [18, -4], [40, -34], [40, 36]],
    ],
  },
};

export function walkSides(rng: Rng, l: Level): Ask {
  const tier = Math.min(Math.max(l.tier, 1), 3);
  const shapes = WALK_SHAPES[tier]!;
  const choices = Object.keys(shapes).map(Number);
  const sides = pick(rng, choices);
  const outline = pick(rng, shapes[sides]!);
  // Upright in tier 1, any turn later (kept to 15 degree steps).
  const turn = tier === 1 ? 0 : (ri(rng, 0, 23) * Math.PI) / 12;
  const points = outline.map(([x, y]): Point => [
    Math.round((x * Math.cos(turn) - y * Math.sin(turn)) * 10) / 10,
    Math.round((x * Math.sin(turn) + y * Math.cos(turn)) * 10) / 10,
  ]);
  const wrong = choices.filter((n) => n !== sides);
  const words = Object.fromEntries(["shape", "one", "other", "next", "again", "choose", "how", "walked", "home", "near"].map((k) => [k, `§walk.${k}`]));

  return {
    game: "walksides",
    payload: { points, start: ri(rng, 0, sides - 1), washes: tier === 3, choices, words },
    correctId: String(sides),
    options: choices.map((n) => ({ id: String(n), label: String(n) })),
    prompt: `walksides.${tier}`,
    vars: {},
    title: "geo.walksides",
    misconception: Object.fromEntries(wrong.map((n) => [String(n), n === sides - 1 ? "missed" : n === sides + 1 ? "twice" : "recount"])),
  };
}
