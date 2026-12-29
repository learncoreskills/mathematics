import { randInt, type Rng } from "@learncoreskills/activity-kit";

import type { Ask } from "./families.js";

// Fair Cake Check (K, equal and unequal parts): the child lays one cake piece on another to see whether they are the
// same size, then says "fair" or "not fair". Tier 1: two pieces that already point the same way, a big
// difference. Tier 2: two pieces, one turned, a smaller difference. Tier 3: three pieces, turned, a small difference.

export type CakeShape = "strip" | "corner" | "slant" | "wedge";

export const CAKE_SHAPES: readonly CakeShape[] = ["strip", "corner", "slant", "wedge"];

export type Point = [number, number];

/**
 * A piece before turning, its anchor corner at (0,0). `size` is the measure that differs between unequal pieces
 * (a width, or the wedge's angle in degrees); `height` is shared by every piece of one cake (the wedge's radius).
 * A piece with a larger `size` always covers a smaller one laid on the same corner.
 */
export function piecePoints(shape: CakeShape, size: number, height: number): Point[] {
  switch (shape) {
    case "strip":
      return [[0, 0], [size, 0], [size, height], [0, height]];
    case "corner":
      return [[0, 0], [size, 0], [0, height]];
    case "slant":
      return [[0, 0], [size + 28, 0], [size, height], [0, height]];
    case "wedge": {
      const arc = Array.from({ length: 13 }, (_, i): Point => {
        const a = (size * i) / 12 * (Math.PI / 180);
        return [height * Math.cos(a), height * Math.sin(a)];
      });
      return [[0, 0], ...arc];
    }
  }
}

/** Turns points a quarter turn at a time about the anchor corner. */
export function turnPoints(points: Point[], rot: number): Point[] {
  const quarter = ((rot / 90) % 4 + 4) % 4;
  return points.map(([x, y]): Point => (quarter === 1 ? [-y, x] : quarter === 2 ? [-x, -y] : quarter === 3 ? [y, -x] : [x, y]));
}

/** A strip looks the same after a half turn; the other shapes only after a full one. */
export const normalTurn = (shape: CakeShape, rot: number): number => rot % (shape === "strip" ? 180 : 360);

const SIZE: Record<CakeShape, { size: [number, number]; height: [number, number] }> = {
  strip: { size: [44, 62], height: [82, 98] },
  corner: { size: [54, 70], height: [82, 98] },
  slant: { size: [42, 54], height: [72, 90] },
  wedge: { size: [40, 58], height: [90, 102] },
};

/** How much bigger the big piece is, per tier: a share of the size, never less than the floor. */
const GAP = [
  { share: 0.36, floor: 17 },
  { share: 0.25, floor: 12 },
  { share: 0.18, floor: 9 },
] as const;

export function cakeCheck(rng: Rng, tier: number): Ask {
  const level = Math.min(3, Math.max(1, tier));
  const count = level === 3 ? 3 : 2;
  const shapeDraw = randInt(rng, 0, CAKE_SHAPES.length - 1);
  // Half the cakes are fair. Quarters of the draw alternate, so that neighbouring first seeds do not all land alike.
  const coin = randInt(rng, 0, 3) % 2;
  const shape = CAKE_SHAPES[(shapeDraw + level + coin) % CAKE_SHAPES.length]!;
  const base = randInt(rng, ...SIZE[shape].size);
  const height = randInt(rng, ...SIZE[shape].height);
  // Shifted by the tier: one seed does not put the big piece in the same place on every tier.
  const big = coin === 0 ? -1 : (randInt(rng, 0, count - 1) + level) % count;
  const extra = Math.max(GAP[level - 1]!.floor, Math.round(base * GAP[level - 1]!.share));
  const sizes = Array.from({ length: count }, (_, i) => (i === big ? base + extra : base));

  const turnsFor = shape === "strip" ? [0, 90] : [0, 90, 180, 270];
  const anyTurn = (): number => turnsFor[randInt(rng, 0, turnsFor.length - 1)]!;
  const rots = Array.from({ length: count }, () => (level === 3 ? anyTurn() : 0));
  if (level === 2) rots[1] = turnsFor[randInt(rng, 1, turnsFor.length - 1)]!;
  if (level === 3 && rots.every((r) => r === rots[0])) rots[2] = turnsFor[(turnsFor.indexOf(rots[0]!) + 1) % turnsFor.length]!;

  const fair = big < 0;
  return {
    game: "cake-check",
    payload: { shape, height, sizes, rots, turns: level > 1 },
    correctId: fair ? "fair" : "unfair",
    options: [{ id: "fair", key: "o.fairSame" }, { id: "unfair", key: "o.notFair" }],
    prompt: level > 1 ? "cakeCheckTurn" : "cakeCheck",
    vars: {},
    misconception: fair ? { unfair: "same-size" } : { fair: "missed-bigger" },
  };
}
