import { shuffle, type Rng } from "@learncoreskills/activity-kit";

import { pick, ri, type Ask, type Level } from "./common.js";

// Tilted Hoop Sort (a shape keeps its name when turned or resized, Corner Cove): the tide has turned rope shapes of
// many sizes; the child floats each one into the lifebuoy hoop with its name.
// Tier 1: two hoops, four true shapes. Tier 2: a third hoop for other shapes, stretched and leaning triangles.
// Tier 3: six shapes with close look-alikes (a curved side, a gap, a cut tip, leaning corners).

export type HoopFigure =
  | "triEven" | "triTall" | "triRight" | "triWide" | "triLean"
  | "square" | "rectShort" | "rectLong"
  | "circle" | "oval" | "rhombus" | "slant" | "trapezoid" | "curvy" | "open";

export type HoopName = "triangle" | "square" | "rectangle" | "other";

export interface FigureShape {
  /** Corner points around the middle, in units of the shape size. */
  points?: [number, number][];
  /** Half width and half height of a round shape. */
  round?: [number, number];
  /** The line from the last point back to the first bulges out through this point. */
  bulge?: [number, number];
  /** The outline has a gap between its last and first points. */
  gap?: boolean;
}

const box = (w: number, h: number): [number, number][] => [[-w, -h], [w, -h], [w, h], [-w, h]];

export const HOOP_FIGURES: Record<HoopFigure, FigureShape> = {
  triEven: { points: [[0, -0.9], [0.78, 0.45], [-0.78, 0.45]] },
  triTall: { points: [[0, -1], [0.36, 0.7], [-0.36, 0.7]] },
  triRight: { points: [[-0.7, -0.7], [0.75, 0.6], [-0.7, 0.6]] },
  triWide: { points: [[0, -0.42], [1, 0.35], [-1, 0.35]] },
  triLean: { points: [[0.85, -0.65], [0.1, 0.6], [-0.95, 0.6]] },
  square: { points: box(0.65, 0.65) },
  rectShort: { points: box(0.85, 0.48) },
  rectLong: { points: box(0.95, 0.32) },
  circle: { round: [0.75, 0.75] },
  oval: { round: [0.95, 0.5] },
  rhombus: { points: [[0, -0.98], [0.5, 0], [0, 0.98], [-0.5, 0]] },
  slant: { points: [[-0.45, -0.42], [1, -0.42], [0.45, 0.42], [-1, 0.42]] },
  trapezoid: { points: [[-0.4, -0.5], [0.4, -0.5], [0.95, 0.5], [-0.95, 0.5]] },
  curvy: { points: [[-0.8, 0.4], [0, -0.9], [0.8, 0.4]], bulge: [0, 1.2] },
  open: { points: [[0.25, 0.5], [0.8, 0.5], [0, -0.85], [-0.8, 0.5], [-0.25, 0.5]], gap: true },
};

export interface HoopRope {
  id: string;
  /** Spoken name: a number and what the outline looks like, never the shape's name. */
  label: string;
  figure: HoopFigure;
  /** Degrees to the right. */
  turn: number;
  size: number;
}

const NAMED: Partial<Record<HoopFigure, HoopName>> = {
  triEven: "triangle", triTall: "triangle", triRight: "triangle", triWide: "triangle", triLean: "triangle",
  square: "square", rectShort: "rectangle", rectLong: "rectangle",
};

/** The words that describe each outline for a child who cannot see it. */
const LOOK: Record<HoopFigure, string> = {
  triEven: "three", triTall: "three", triRight: "three", triWide: "three", triLean: "three",
  square: "same4", rectShort: "long4", rectLong: "long4",
  circle: "round", oval: "round", rhombus: "sharp4", slant: "sharp4", trapezoid: "lean4", curvy: "curvy", open: "gap",
};

/** Why a shape that fits no named hoop was put in one. */
const TRICK: Partial<Record<HoopFigure, string>> = {
  circle: "round", oval: "round", rhombus: "diamond", slant: "slant", trapezoid: "four", curvy: "curvy", open: "open",
  rectShort: "long", rectLong: "long",
};

const TRIANGLES: Record<number, HoopFigure[]> = {
  1: ["triEven", "triTall", "triRight"],
  2: ["triEven", "triTall", "triRight", "triWide", "triLean"],
  3: ["triTall", "triRight", "triWide", "triLean"],
};

/** Shapes for the "other" hoop. A square is a rectangle, so it is never offered beside a Rectangles hoop. */
const OTHERS: Record<number, Record<"square" | "rectangle", HoopFigure[]>> = {
  2: { square: ["circle", "oval", "rectLong", "rhombus"], rectangle: ["circle", "oval", "trapezoid", "slant"] },
  3: { square: ["curvy", "open", "rhombus", "rectShort", "trapezoid"], rectangle: ["curvy", "open", "slant", "trapezoid", "rhombus"] },
};

export function tideHoops(rng: Rng, l: Level): Ask {
  const tier = Math.min(3, Math.max(1, l.tier));
  const second = pick(rng, ["square", "rectangle"] as const);
  const total = tier + 3;
  const triangles = tier === 1 ? ri(rng, 1, 3) : ri(rng, 1, 2);
  const seconds = tier === 1 ? total - triangles : ri(rng, 1, 2);
  const figures: HoopFigure[] = shuffle(rng, TRIANGLES[tier]!).slice(0, triangles);
  const secondFigures: HoopFigure[] = second === "square" ? ["square", "square", "square"] : shuffle(rng, ["rectShort", "rectLong", pick(rng, ["rectShort", "rectLong"] as const)] as HoopFigure[]);
  figures.push(...secondFigures.slice(0, seconds));
  if (tier > 1) {
    let pool = shuffle(rng, OTHERS[tier]![second]);
    // The hardest round always holds a near-triangle with a curved side or a gap.
    if (tier === 3) {
      const near = pick(rng, ["curvy", "open"] as const);
      pool = [near, ...pool.filter((f) => f !== near)];
    }
    figures.push(...pool.slice(0, total - figures.length));
  }
  const scales = tier === 1 ? [0.7, 1] : [0.55, 0.75, 1];
  const sizes = shuffle(rng, [scales[0]!, scales[scales.length - 1]!, ...figures.slice(2).map(() => pick(rng, scales))]);
  const shapes: HoopRope[] = shuffle(rng, figures).map((figure, i) => ({
    id: `s${i + 1}`,
    label: `§th.shape ${i + 1}: §th.look.${LOOK[figure]}`,
    figure,
    // Never standing square to the screen.
    turn: 90 * ri(rng, 0, 3) + 15 * ri(rng, 1, 5),
    size: sizes[i]!,
  }));
  const names: HoopName[] = tier === 1 ? ["triangle", second] : ["triangle", second, "other"];
  const hoops = names.map((id) => ({ id, label: `§th.hoop.${id}` }));
  const home = shapes.map((s) => {
    const name = NAMED[s.figure];
    return name !== undefined && names.includes(name) ? name : "other";
  });
  const write = (bins: HoopName[]): string => shapes.map((s, i) => `${s.id}=${bins[i]!}`).join(",");
  const slip = (i: number): string => (home[i] === "other" ? TRICK[shapes[i]!.figure]! : `is-${home[i]!}`);
  const correctId = write(home);
  const misconception: Record<string, string> = {};
  // Every answer with one or two shapes in the wrong hoop names its first slip.
  for (let i = 0; i < shapes.length; i++) {
    for (const a of names) {
      if (a === home[i]) continue;
      const one = home.map((h, k) => (k === i ? a : h));
      misconception[write(one)] = slip(i);
      for (let j = i + 1; j < shapes.length; j++) {
        for (const b of names) {
          if (b !== home[j]) misconception[write(one.map((h, k) => (k === j ? b : h)))] = slip(i);
        }
      }
    }
  }
  return {
    game: "tidehoops",
    payload: {
      shapes,
      hoops,
      words: { pile: "§th.pile", hoop: "§th.hoopWord", back: "§th.back", placed: "§th.placed", removed: "§th.removed", chosen: "§th.chosen" },
    },
    correctId,
    options: [correctId, ...Object.keys(misconception)].map((id) => ({ id, label: id })),
    prompt: tier === 1 ? "tidehoops" : "tidehoops.other",
    vars: {},
    title: "geo.tidehoops",
    misconception,
  };
}
