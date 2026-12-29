import { shuffle, type Rng } from "@learncoreskills/activity-kit";

import { place, SHAPES, spotsOf, type Edge, type Point, type SpotKind } from "./balloons.js";
import { ri, type Ask, type Level } from "./common.js";

// Ladybird Stop (corners, sides, curved edges): a ladybird walks round a shape and stops beside a dot, and the child
// names the part under each dot. What a dot is on is worked out from the outline itself (see `spotsOf`).
// Tier 1: upright straight-edged shapes, corner or side. Tier 2: straight and curved edges, three names.
// Tier 3: turned shapes with corners that point inwards, wide corners and gentle curves.

export interface Stop {
  kind: SpotKind;
  /** The dot on the outline, on a 100 by 100 board. */
  x: number;
  y: number;
  /** The direction pointing out of the shape at the dot (length 1). */
  nx: number;
  ny: number;
}

export type LadybirdVerdict = "right" | "cornerMissed" | "sideCorner" | "curveCorner" | "sideCurve" | "curveSide";

/** A side or curve dot stays this far from every corner, so it is clear which part it is on. */
export const APART_FROM_CORNER = 9;
const SCALE = 1.15;

export const LADYBIRD_SHAPES: Record<string, Edge[]> = {
  ...SHAPES,
  // A triangle with one side bowed out.
  sail: [
    { a: [-24, 19], b: [0, -23] },
    { a: [0, -23], b: [24, 19] },
    { a: [24, 19], b: [-24, 19], c: [[10, 32], [-10, 32]] },
  ],
  // A square with two sides bowed out, only a little.
  pillow: [
    { a: [-22, -22], b: [22, -22] },
    { a: [22, -22], b: [22, 22], c: [[32, -8], [32, 8]] },
    { a: [22, 22], b: [-22, 22] },
    { a: [-22, 22], b: [-22, -22], c: [[-32, 8], [-32, -8]] },
  ],
};

export const LADYBIRD_TIERS: Record<number, { shapes: string[]; angles: number[]; stops: number }> = {
  1: { shapes: ["triangle", "square", "rectangle", "trapezoid", "pentagon", "house"], angles: [0], stops: 4 },
  // Every tier 2 shape has both straight sides and curved edges, so every walk asks for both.
  2: { shapes: ["semicircle", "quarter", "dshape", "arch", "stadium", "sail"],angles: [0, 90, 180, 270], stops: 5 },
  3: { shapes: ["ell", "arrow", "bite", "hexagon", "oneRound", "twoRound", "pillow", "sail"], angles: [30, 45, 60, 120, 135, 150, 210, 225, 300, 315, 330], stops: 6 },
};

const grow = (p: Point): Point => [50 + (p[0] - 50) * SCALE, 50 + (p[1] - 50) * SCALE];
const round = (v: number): number => Math.round(v * 100) / 100;
const xy = (p: Point): string => `${round(p[0])} ${round(p[1])}`;

/** Every dot the ladybird may stop at, in walking order round the outline. */
export function stopsOf(edges: Edge[]): Stop[] {
  const all = spotsOf(edges);
  const corners = all.filter((s) => s.kind === "corner");
  return all
    .filter((s) => s.kind === "corner" || corners.every((c) => Math.hypot(c.x - s.x, c.y - s.y) >= APART_FROM_CORNER))
    .map((s) => {
      const d = Math.hypot(s.bx - s.x, s.by - s.y);
      return { kind: s.kind, x: round(s.x), y: round(s.y), nx: round((s.bx - s.x) / d), ny: round((s.by - s.y) / d) };
    });
}

/** Two names taking turns all the way: a child could answer by the rhythm alone. */
const takesTurns = (stops: Stop[]): boolean =>
  new Set(stops.map((s) => s.kind)).size === 2 && stops.every((s, i) => i === 0 || s.kind !== stops[i - 1]!.kind);

/** `count` stops in walking order, with every kind of part the shape has. */
function walk(rng: Rng, all: Stop[], count: number): Stop[] {
  const n = Math.min(count, all.length);
  for (;;) {
    const order = shuffle(rng, all.map((_, i) => i));
    const first = (["corner", "side", "curve"] as const).flatMap((k) => order.filter((i) => all[i]!.kind === k).slice(0, 1));
    const chosen = [...first, ...order.filter((i) => !first.includes(i))].slice(0, n).sort((a, b) => a - b);
    const from = ri(rng, 0, n - 1);
    let stops = [...chosen.slice(from), ...chosen.slice(0, from)].map((i) => all[i]!);
    if (ri(rng, 0, 1) === 1) stops = stops.reverse();
    if (!takesTurns(stops)) return stops;
  }
}

/** Right when every dot got its own name; else the first mix-up. */
export function judgeLadybird(stops: Pick<Stop, "kind">[], said: SpotKind[]): LadybirdVerdict {
  for (const [i, s] of stops.entries()) {
    const name = said[i];
    if (name === s.kind) continue;
    if (s.kind === "corner") return "cornerMissed";
    if (s.kind === "side") return name === "corner" ? "sideCorner" : "sideCurve";
    return name === "corner" ? "curveCorner" : "curveSide";
  }
  return "right";
}

const WORDS = ["board", "stop", "of", "done", "undo", "ready", "miss"];

export function ladybirdStop(rng: Rng, l: Level): Ask {
  const tier = Math.min(Math.max(l.tier, 1), 3);
  const cfg = LADYBIRD_TIERS[tier]!;
  // Not `pick`: neighbouring seeds start with close numbers, and would show the same shape. A shuffle draws several.
  const shape = shuffle(rng, cfg.shapes)[0]!;
  const angle = cfg.angles[ri(rng, 0, 9999) % cfg.angles.length]!;
  const edges = place(LADYBIRD_SHAPES[shape]!, angle).map(
    (e): Edge => ({ a: grow(e.a), b: grow(e.b), ...(e.c && { c: [grow(e.c[0]), grow(e.c[1])] as [Point, Point] }) }),
  );
  const stops = walk(rng, stopsOf(edges), cfg.stops);
  const path = `M${xy(edges[0]!.a)} ${edges.map((e) => (e.c ? `C${xy(e.c[0])} ${xy(e.c[1])} ${xy(e.b)}` : `L${xy(e.b)}`)).join(" ")}Z`;

  const buttons: { kind: SpotKind; label: string }[] =
    tier === 1
      ? [{ kind: "corner", label: "§lb.corner" }, { kind: "side", label: "§lb.side" }]
      : [{ kind: "corner", label: "§lb.corner" }, { kind: "side", label: "§lb.straight" }, { kind: "curve", label: "§lb.curve" }];

  // Only the mix-ups this walk allows.
  const slips = new Set<LadybirdVerdict>();
  stops.forEach((s, i) => {
    for (const b of buttons) {
      const said = stops.map((o) => o.kind);
      said[i] = b.kind;
      const v = judgeLadybird(stops, said);
      if (v !== "right") slips.add(v);
    }
  });
  const verdicts: LadybirdVerdict[] = ["right", ...slips];

  return {
    game: "ladybird",
    payload: { shape, path, stops, buttons, words: Object.fromEntries(WORDS.map((k) => [k, `§lb.${k}`])) },
    correctId: "right",
    options: verdicts.map((v) => ({ id: v, label: `§lb.v.${v}` })),
    prompt: tier === 1 ? "ladybird.two" : "ladybird.three",
    vars: {},
    title: "geo.ladybird",
    misconception: Object.fromEntries([...slips].map((v) => [v, v])),
  };
}
