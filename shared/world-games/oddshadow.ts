import { shuffle, type Rng } from "@learncoreskills/activity-kit";

import { pick, ri, type Ask, type Level } from "./common.js";
import { OUTLINES, type RopeKind, type RopePiece } from "./shaperopes.js";

// Odd Shadow Out (matching same shapes): each cave wall holds three shadows, two cast by the same kind of shape and one
// by another, and the child taps the other one on every wall. The three shadows of a wall always differ in size and in
// colour, so neither tells anything; later the shadows are turned and the odd shape is a close one, then the two partners
// are drawn with other proportions. No wall holds two names for one shape (square with rectangle or diamond).

export interface ShadowWall {
  shadows: RopePiece[];
}

interface Plan {
  walls: number;
  /** Shapes the two partners can be. */
  pairs: RopeKind[];
  /** Shapes the odd shadow can be, per partner shape. */
  odd: Record<RopeKind, RopeKind[]>;
  turned: boolean;
  reshaped: boolean;
}

/** Clearly different shapes. */
const FAR: Record<RopeKind, RopeKind[]> = {
  circle: ["triangle", "square", "hexagon"],
  triangle: ["circle", "square", "hexagon"],
  square: ["circle", "triangle"],
  hexagon: ["circle", "triangle"],
  oval: [],
  rectangle: [],
  rhombus: [],
  pentagon: [],
};

/** Shapes that are easy to take for each other. */
const NEAR: Record<RopeKind, RopeKind[]> = {
  circle: ["oval"],
  oval: ["circle"],
  triangle: ["rhombus", "rectangle", "pentagon"],
  square: ["pentagon", "hexagon"],
  rectangle: ["rhombus", "triangle"],
  rhombus: ["rectangle", "triangle"],
  pentagon: ["hexagon", "square"],
  hexagon: ["pentagon"],
};

export const SHADOW_PLANS: Plan[] = [
  { walls: 2, pairs: ["circle", "triangle", "square", "hexagon"], odd: FAR, turned: false, reshaped: false },
  { walls: 3, pairs: ["circle", "oval", "triangle", "square", "rectangle", "pentagon", "hexagon"], odd: NEAR, turned: true, reshaped: false },
  { walls: 3, pairs: ["triangle", "rectangle", "rhombus", "pentagon", "hexagon"], odd: NEAR, turned: true, reshaped: true },
];

const SCALES = [0.6, 0.8, 1];
export const SHADOW_COLOURS = [0, 1, 2, 3];
const ANGLES = [0, 45, 90, 135, 180, 225, 270, 315];

export function oddShadow(rng: Rng, l: Level): Ask {
  const tier = Math.min(Math.max(l.tier, 1), SHADOW_PLANS.length);
  const plan = SHADOW_PLANS[tier - 1]!;
  // Each wall has its own partner shape, so every slip names one wall.
  const kinds = shuffle(rng, plan.pairs).slice(0, plan.walls);
  const answers: number[] = [];

  const walls: ShadowWall[] = kinds.map((kind, w) => {
    const other = pick(rng, plan.odd[kind]);
    const at = ri(rng, 0, 2);
    answers.push(at);
    const scales = shuffle(rng, SCALES);
    const colours = shuffle(rng, SHADOW_COLOURS).slice(0, 3);
    const drawings = plan.reshaped ? shuffle(rng, OUTLINES[kind]).slice(0, 2) : [OUTLINES[kind][0]!, OUTLINES[kind][0]!];
    const angles = plan.turned ? shuffle(rng, ANGLES).slice(0, 3) : [0, 0, 0];
    let partner = 0;
    const shadows = [0, 1, 2].map((i): RopePiece => {
      const shape = i === at ? other : kind;
      const outline = i === at ? pick(rng, plan.reshaped ? OUTLINES[other] : [OUTLINES[other][0]!]) : drawings[partner++]!;
      return { id: `w${w}-${i}`, kind: shape, ...outline, angle: shape === "circle" ? 0 : angles[i]!, scale: scales[i]!, colour: colours[i]! };
    });
    return { shadows };
  });

  const correctId = answers.map((a) => `s${a}`).join(".");
  const slips = kinds.map((k) => `pair_${k}`);
  const words = Object.fromEntries(
    [
      "wall", "shadow", "found", "partner",
      ...Object.keys(OUTLINES).map((k) => `d.${k}`),
      ...SHADOW_COLOURS.map((c) => `c.${c}`),
    ].map((k) => [k, `§odd.${k}`]),
  );

  return {
    game: "oddshadow",
    payload: { walls, words },
    correctId,
    options: [{ id: correctId, label: "§odd.all" }, ...slips.map((id) => ({ id, label: `§reason.${id}` }))],
    prompt: `oddshadow.${tier}`,
    vars: {},
    title: "geo.oddshadow",
    misconception: Object.fromEntries(slips.map((id) => [id, id])),
  };
}
