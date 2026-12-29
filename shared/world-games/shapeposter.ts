import { shuffle, type Rng } from "@learncoreskills/activity-kit";

import { byTier, pick, ri, type Ask, type Level } from "./common.js";
import { outline, type MarchKind } from "./marchgate.js";

// Shape Poster (K: rectangles and hexagons in any orientation): the child takes the named shape out of a toy box and
// poses it, stamping each new-looking pose on a poster. Tier 1: three pictures, turn and stretch. Tier 2: four, near-miss
// toys, and a knob that can spoil the shape (lean a rectangle, change a hexagon's corners). Tier 3: five, and every
// picture starts spoiled, so the child must repair it first.

export type PosterShape = "rect" | "hex";
export type Knob = "turn" | "long" | "big" | "trap";

export interface Pose {
  /** Steps of 30 degrees, 0..5. */
  turn: number;
  /** How stretched, 0..2. */
  long: number;
  /** 0 small, 1 big. */
  big: number;
  /** 0 keeps the shape. Rectangle: -1 / 1 leans the corners. Hexagon: -1 has five corners, 1 has seven. */
  trap: number;
}

export const START: Pose = { turn: 0, long: 0, big: 1, trap: 0 };
export const ANSWER = "poster";

/** The next position of a knob: what one press of its button does. */
export function press(pose: Pose, knob: Knob): Pose {
  if (knob === "turn") return { ...pose, turn: (pose.turn + 1) % 6 };
  if (knob === "long") return { ...pose, long: (pose.long + 1) % 3 };
  if (knob === "big") return { ...pose, big: 1 - pose.big };
  return { ...pose, trap: pose.trap === 0 ? 1 : pose.trap === 1 ? -1 : 0 };
}

type Point = [number, number];

/** The corners of a pose, round the middle of a -50..50 box. */
export function posePoints(shape: PosterShape, pose: Pose): Point[] {
  let base: Point[];
  if (shape === "rect") {
    const long = [1.6, 2.6, 4][pose.long]!;
    const lean = pose.trap * 0.65; // about 33 degrees away from a square corner
    base = [[-long + lean, -1], [long + lean, -1], [long - lean, 1], [-long - lean, 1]];
  } else {
    const stretch = [1, 1.6, 2.4][pose.long]!;
    const n = 6 + pose.trap;
    base = Array.from({ length: n }, (_, i) => {
      const a = (2 * Math.PI * i) / n;
      return [Math.cos(a) * stretch, Math.sin(a)];
    });
  }
  const xs = base.map((p) => p[0]);
  const ys = base.map((p) => p[1]);
  const cx = (Math.min(...xs) + Math.max(...xs)) / 2;
  const cy = (Math.min(...ys) + Math.max(...ys)) / 2;
  const scale = (pose.big === 1 ? 44 : 25) / Math.max(...base.map(([x, y]) => Math.hypot(x - cx, y - cy)));
  const a = (pose.turn * Math.PI) / 6;
  return base.map(([x, y]) => {
    const px = (x - cx) * scale;
    const py = (y - cy) * scale;
    return [px * Math.cos(a) - py * Math.sin(a), px * Math.sin(a) + py * Math.cos(a)];
  });
}

/** Two poses look alike when their corners fall in the same places (a half turn of a rectangle changes nothing). */
export function samePose(shape: PosterShape, a: Pose, b: Pose): boolean {
  const first = posePoints(shape, a);
  const second = posePoints(shape, b);
  return first.length === second.length && first.every(([x, y]) => second.some(([u, v]) => Math.hypot(x - u, y - v) < 4));
}

export interface Toy {
  id: string;
  kind: MarchKind;
  d: string;
  angle: number;
  colour: number;
}

const DECOYS: Record<PosterShape, [MarchKind[], MarchKind[], MarchKind[]]> = {
  rect: [["circle", "triangle"], ["slant", "trapezoid", "hex", "oval", "pentagon"], ["slant", "trapezoid", "pentagon", "gapRect", "pill", "arch"]],
  hex: [["circle", "triangle"], ["pentagon", "seven", "rect", "oval", "circle"], ["pentagon", "seven", "gapHex", "trapezoid", "rect", "arch"]],
};

export const brokeSlip = (shape: PosterShape, trap: number): string => (shape === "rect" ? "broke_lean" : trap < 0 ? "broke_five" : "broke_seven");

const KINDS: MarchKind[] = ["rect", "hex", "triangle", "circle", "oval", "trapezoid", "slant", "pentagon", "seven", "gapRect", "gapHex", "pill", "arch"];
const WORDS = [
  "box", "toy", "how", "howBox", "yours", "poster", "frame", "empty", "stamp", "same", "stamped", "still",
  "knob.turn", "knob.long", "knob.big", "knob.trap",
  ...KINDS.map((k) => `d.${k}`),
];

export function shapePoster(rng: Rng, l: Level): Ask {
  const tier = l.tier;
  const shape = pick(rng, ["rect", "hex"] as const);
  const decoys = shuffle(rng, byTier(tier, ...DECOYS[shape])).slice(0, byTier(tier, 2, 3, 4));
  const toys: Toy[] = shuffle(rng, [shape, ...decoys] as MarchKind[]).map((kind, i) => ({
    id: `t${i + 1}`,
    kind,
    d: outline(rng, kind, tier),
    angle: pick(rng, [0, 90]) + pick(rng, [-1, 1]) * ri(rng, 20, 40),
    colour: ri(rng, 0, 4),
  }));
  const frames = byTier(tier, 3, 4, 5);
  const knobs: Knob[] = byTier<Knob[]>(tier, ["turn", "long"], ["turn", "long", "big", "trap"], ["turn", "long", "big", "trap"]);
  const wonks = tier >= 3 ? Array.from({ length: frames }, () => pick(rng, [-1, 1])) : [];

  const broken = !knobs.includes("trap") ? [] : shape === "rect" ? ["broke_lean"] : ["broke_five", "broke_seven"];
  const slips = [...decoys.map((k) => `let_${k}`), ...broken];
  const words = Object.fromEntries(WORDS.map((k) => [k, `§sp.${k}`]));
  words["knob.trap"] = `§sp.knob.trap.${shape}`;
  words["still"] = `§sp.still.${shape}`;

  return {
    game: "shapeposter",
    payload: { shape, toys, frames, knobs, wonks, words },
    correctId: ANSWER,
    options: [{ id: ANSWER, label: "§sp.done" }, ...slips.map((id) => ({ id, label: `§reason.${id}` }))],
    prompt: `shapeposter.${shape}.${Math.min(tier, 3)}`,
    vars: { n: frames },
    title: "geo.shapeposter",
    misconception: Object.fromEntries(slips.map((id) => [id, id])),
  };
}
