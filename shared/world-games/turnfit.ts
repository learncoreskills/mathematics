import { shuffle, type Rng } from "@learncoreskills/activity-kit";

import { pick, ri, type Ask, type Level, type Opt } from "./common.js";

// Patch the Sail (shapes stay the same when turned or resized, Corner Cove): a sail has a tilted hole. The child picks
// the patch with the same shape, then turns it (steps of 45 degrees) and resizes it until it covers the hole.
// Tier 1: square, rectangle or triangle, two upright patches. Tier 2: six hole shapes, three turned patches. Tier 3:
// four turned patches with close look-alikes.

export type FitShape = "square" | "rectangle" | "triangle" | "corner" | "rhombus" | "trapezoid";

/** Corner points of each shape around its middle, in units of the patch size. */
export const FIT_POINTS: Record<FitShape, [number, number][]> = {
  square: [[-0.62, -0.62], [0.62, -0.62], [0.62, 0.62], [-0.62, 0.62]],
  rectangle: [[-0.9, -0.4], [0.9, -0.4], [0.9, 0.4], [-0.9, 0.4]],
  triangle: [[0, -0.9], [0.52, 0.6], [-0.52, 0.6]],
  corner: [[-0.5, -0.75], [0.75, 0.55], [-0.5, 0.55]],
  rhombus: [[0, -0.95], [0.48, 0], [0, 0.95], [-0.48, 0]],
  trapezoid: [[-0.42, -0.48], [0.42, -0.48], [0.88, 0.48], [-0.88, 0.48]],
};

/** How many 45 degree turns bring a shape back onto itself. */
export const FIT_PERIOD: Record<FitShape, number> = { square: 2, rectangle: 4, triangle: 8, corner: 8, rhombus: 4, trapezoid: 8 };

export const FIT_SCALES = [0.5, 0.72, 0.95] as const;
export const FIT_TURNS = 8;

export interface FitPatch {
  shape: FitShape;
  /** 45 degree turns to the right. */
  turn: number;
  /** Index in FIT_SCALES. */
  size: number;
}

/**
 * The patches offered beside each hole shape, per tier (tier 1 takes one of the two). In tiers 1 and 2 every shape is
 * as often a wrong patch as its share of holes allows, so no shape is a safe tap without looking at the hole.
 */
const OTHERS: Record<number, Partial<Record<FitShape, FitShape[]>>> = {
  1: { square: ["triangle", "rectangle"], rectangle: ["triangle", "square"], triangle: ["square", "rectangle"] },
  2: {
    square: ["rhombus", "triangle"],
    rectangle: ["square", "corner"],
    triangle: ["corner", "trapezoid"],
    corner: ["triangle", "rectangle"],
    rhombus: ["square", "trapezoid"],
    trapezoid: ["rectangle", "rhombus"],
  },
  3: {
    square: ["rhombus", "rectangle", "trapezoid"],
    rectangle: ["square", "rhombus", "trapezoid"],
    triangle: ["corner", "trapezoid", "rhombus"],
    corner: ["triangle", "trapezoid", "rectangle"],
    rhombus: ["square", "rectangle", "triangle"],
    trapezoid: ["rectangle", "triangle", "square"],
  },
};

export const fitId = (p: FitPatch): string => `${p.shape}:${p.turn % FIT_PERIOD[p.shape]}:${p.size}`;

function slip(hole: FitPatch, said: FitPatch): string {
  if (said.shape !== hole.shape) {
    const both = [hole.shape, said.shape];
    if (both.includes("square") && both.includes("rhombus")) return "diamond";
    if (both.includes("triangle") && both.includes("corner")) return "other-triangle";
    return "other-shape";
  }
  const turned = said.turn === hole.turn % FIT_PERIOD[hole.shape];
  if (!turned) return said.size === hole.size ? "turn" : "turn-size";
  return "size";
}

export function turnFit(rng: Rng, l: Level): Ask {
  const tier = Math.min(3, Math.max(1, l.tier));
  const table = OTHERS[tier]!;
  const shape = pick(rng, Object.keys(table) as FitShape[]);
  const period = FIT_PERIOD[shape];
  // The hole is never upright.
  const hole: FitPatch = { shape, turn: ri(rng, 1, period - 1), size: ri(rng, 0, 2) };
  const otherSize = (): number => (hole.size + ri(rng, 1, 2)) % FIT_SCALES.length;
  const startTurn = (): number => {
    if (tier === 1) return 0;
    // Never already turned the right way.
    return (hole.turn + ri(rng, 1, period - 1) + period * ri(rng, 0, FIT_TURNS / period - 1)) % FIT_TURNS;
  };
  const others = tier === 1 ? [pick(rng, table[shape]!)] : table[shape]!;
  const pieces: FitPatch[] = shuffle(rng, [shape, ...others]).map((s) => ({
    shape: s,
    turn: s === shape ? startTurn() : tier === 1 ? 0 : ri(rng, 0, FIT_TURNS - 1),
    size: otherSize(),
  }));
  const correctId = fitId(hole);
  const options: Opt[] = [];
  const misconception: Record<string, string> = {};
  for (const piece of pieces) {
    for (let turn = 0; turn < FIT_PERIOD[piece.shape]; turn++) {
      for (let size = 0; size < FIT_SCALES.length; size++) {
        const said: FitPatch = { shape: piece.shape, turn, size };
        const id = fitId(said);
        options.push({ id, label: `§fit.n.${piece.shape} · ↻${turn} · ▲${size + 1}` });
        if (id !== correctId) misconception[id] = slip(hole, said);
      }
    }
  }
  return {
    game: "turnfit",
    payload: {
      hole,
      pieces,
      words: {
        sail: "§fit.sail",
        patches: "§fit.patches",
        patch: "§fit.patch",
        controls: "§fit.controls",
        left: "§fit.left",
        right: "§fit.right",
        smaller: "§fit.smaller",
        bigger: "§fit.bigger",
        turned: "§fit.turned",
        resized: "§fit.resized",
      },
    },
    correctId,
    options,
    prompt: "turnfit",
    vars: {},
    title: "geo.turnfit",
    misconception,
  };
}
