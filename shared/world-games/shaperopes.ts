import { shuffle, type Rng } from "@learncoreskills/activity-kit";

import { pick, type Ask, type Level } from "./common.js";

// Same Shape Ropes (matching same shapes): every boat flies a shape and the child ties it to the post with the same
// shape. Size and colour always differ, later the shapes are turned, then drawn with other proportions, so only the kind
// of shape links a pair. Some posts stay empty, so the last rope is never free. No set holds two names for one shape
// (square with rectangle, square with diamond).

export type RopeKind = "circle" | "oval" | "triangle" | "square" | "rectangle" | "rhombus" | "pentagon" | "hexagon";

export interface RopePiece {
  id: string;
  kind: RopeKind;
  /** Corners around the centre, in a -50..50 box; empty for round shapes. */
  points: [number, number][];
  /** Half width and half height of a round shape (0 for the others). */
  rx: number;
  ry: number;
  /** Degrees the drawing is turned. */
  angle: number;
  scale: number;
  /** Index into the screen's colours. */
  colour: number;
}

type Outline = Pick<RopePiece, "points" | "rx" | "ry">;

const poly = (points: [number, number][]): Outline => ({ points, rx: 0, ry: 0 });
const box = (w: number, h: number): Outline => poly([[-w, -h], [w, -h], [w, h], [-w, h]]);
const diamond = (w: number): Outline => poly([[0, -46], [w, 0], [0, 46], [-w, 0]]);
const oval = (rx: number, ry: number): Outline => ({ points: [], rx, ry });
const regular = (sides: number, sx: number, sy: number): Outline =>
  poly(
    Array.from({ length: sides }, (_, i): [number, number] => {
      const a = ((i * 360) / sides - 90) * (Math.PI / 180);
      return [Math.round(44 * sx * Math.cos(a) * 10) / 10, Math.round(44 * sy * Math.sin(a) * 10) / 10];
    }),
  );

/** The ways each shape is drawn; the first is the plain one. */
export const OUTLINES: Record<RopeKind, Outline[]> = {
  circle: [oval(38, 38)],
  oval: [oval(46, 27), oval(46, 19)],
  triangle: [
    poly([[0, -44], [38, 22], [-38, 22]]),
    poly([[-28, -32], [-28, 28], [36, 28]]),
    poly([[0, -46], [16, 36], [-16, 36]]),
    poly([[-45, 12], [45, 12], [-18, -18]]),
  ],
  square: [box(31, 31)],
  rectangle: [box(43, 21), box(45, 12)],
  rhombus: [diamond(26), diamond(17)],
  pentagon: [regular(5, 1, 1), regular(5, 0.75, 1)],
  hexagon: [regular(6, 1, 1), regular(6, 1, 0.72)],
};

interface Plan {
  boats: number;
  posts: number;
  /** The shapes of the round; "four" is one of the four-sided names. */
  kinds: (RopeKind | "four")[];
  fours: RopeKind[];
  turned: boolean;
  reshaped: boolean;
}

const SIX: Plan["kinds"] = ["circle", "oval", "triangle", "four", "pentagon", "hexagon"];
const PLANS: Plan[] = [
  { boats: 3, posts: 4, kinds: ["circle", "triangle", "four", "hexagon"], fours: ["square", "rectangle"], turned: false, reshaped: false },
  { boats: 4, posts: 5, kinds: ["circle", "oval", "triangle", "four", "hexagon"], fours: ["square", "rectangle"], turned: false, reshaped: false },
  { boats: 4, posts: 5, kinds: SIX, fours: ["square", "rectangle"], turned: true, reshaped: false },
  { boats: 4, posts: 6, kinds: SIX, fours: ["square", "rectangle", "rhombus"], turned: true, reshaped: true },
  { boats: 5, posts: 6, kinds: SIX, fours: ["square", "rectangle", "rhombus"], turned: true, reshaped: true },
];

const SCALES = [0.6, 0.8, 1];
const COLOURS = [0, 1, 2, 3, 4];

export function shapeRopes(rng: Rng, l: Level): Ask {
  const tier = Math.min(Math.max(l.tier, 1), PLANS.length);
  const plan = PLANS[tier - 1]!;
  const four = pick(rng, plan.fours);
  const drawn = shuffle(rng, plan.kinds.map((k) => (k === "four" ? four : k)));
  const boatKinds = drawn.slice(0, plan.boats);
  const postKinds = shuffle(rng, drawn.slice(0, plan.posts));
  // Each boat's partner wears the next boat's colour, so tying by colour is always wrong.
  const colours = shuffle(rng, COLOURS).slice(0, plan.boats);

  const boats = boatKinds.map((kind, i) => {
    const outline = pick(rng, plan.reshaped ? OUTLINES[kind] : [OUTLINES[kind][0]!]);
    const angle = plan.turned && kind !== "circle" ? pick(rng, [0, 1, 2, 3, 4, 5, 6, 7]) * 45 : 0;
    return { id: `b${i + 1}`, kind, ...outline, angle, scale: pick(rng, SCALES), colour: colours[i]! };
  });

  const posts: RopePiece[] = postKinds.map((kind, i) => {
    const id = `p${i + 1}`;
    const b = boatKinds.indexOf(kind);
    const boat = boats[b];
    const others = OUTLINES[kind].filter((o) => JSON.stringify(o.points) !== JSON.stringify(boat?.points) || o.ry !== boat?.ry);
    const outline = plan.reshaped && others.length > 0 ? pick(rng, others) : OUTLINES[kind][0]!;
    // A turned partner is turned differently from its boat.
    const angle = plan.turned && kind !== "circle" ? ((boat?.angle ?? 0) + pick(rng, [30, 60, 105, 150])) % 360 : 0;
    const scale = pick(rng, SCALES.filter((s) => s !== boat?.scale));
    const colour = boat === undefined ? pick(rng, colours) : colours[(b + 1) % colours.length]!;
    return { id, kind, ...outline, angle, scale, colour };
  });

  const correctId = boats.map((b) => posts.find((p) => p.kind === b.kind)!.id).join(".");
  // A wrong rope ends the turn, so a slip is "tied by colour" or "which boat shape was looked for".
  const slips = ["colour", ...boatKinds.map((k) => `want_${k}`)];
  const words = Object.fromEntries(
    [
      "how", "boats", "posts", "boat", "post", "tied", "picked",
      ...Object.keys(OUTLINES).map((k) => `d.${k}`),
      ...COLOURS.map((c) => `c.${c}`),
    ].map((k) => [k, `§rope.${k}`]),
  );

  return {
    game: "shaperopes",
    payload: { boats, posts, words },
    correctId,
    options: [{ id: correctId, label: "§rope.all" }, ...slips.map((id) => ({ id, label: `§reason.${id}` }))],
    prompt: `ropes.${Math.min(tier, 4)}`,
    vars: {},
    title: "geo.ropes",
    misconception: Object.fromEntries(slips.map((id) => [id, id])),
  };
}
