import { shuffle, type Rng } from "@learncoreskills/activity-kit";

import { place, SHAPES, spotsOf, type Edge, type Point } from "./balloons.js";
import { pick, ri, type Ask, type Level } from "./common.js";

// Pointy or Round Hoops (corners and curved edges): the child puts drawn shapes into hoops. Whether a shape has a
// corner or a curved edge is read from its own outline, never from its name.
// Tier 1: two hoops (corners, no corners); shapes are all straight or all round.
// Tier 2: the same hoops, turned shapes, some round in places but with a corner, some with straight sides but none.
// Tier 3: two overlapping hoops (a corner, a curved edge), shapes with both go in the middle.

export type HoopId = "corner" | "none" | "both" | "curve";

export interface HoopShape {
  id: string;
  name: string;
  /** The outline, on a 100 by 100 board. */
  path: string;
  corner: boolean;
  curve: boolean;
  straight: boolean;
  colour: number;
}

export type HoopVerdict = "ok" | "curvy" | "side" | "pointy" | "round" | "half" | "extra" | "swapped";

/** A smooth pebble through five points (Catmull-Rom), so it never has a corner. */
function pebble(rng: Rng): Edge[] {
  const p = Array.from({ length: 5 }, (_, i): Point => {
    const r = ri(rng, 20, 29);
    return [r * Math.sin((2 * Math.PI * i) / 5), -r * Math.cos((2 * Math.PI * i) / 5)];
  });
  const at = (i: number): Point => p[(i + 5) % 5]!;
  return p.map((a, i): Edge => {
    const [before, b, after] = [at(i - 1), at(i + 1), at(i + 2)];
    return {
      a,
      b,
      c: [
        [a[0] + (b[0] - before[0]) / 6, a[1] + (b[1] - before[1]) / 6],
        [b[0] - (after[0] - a[0]) / 6, b[1] - (after[1] - a[1]) / 6],
      ],
    };
  });
}

const poly = (p: Point[]): Edge[] => p.map((a, i) => ({ a, b: p[(i + 1) % p.length]! }));

const EXTRA: Record<string, Edge[]> = {
  kite: poly([[0, -27], [18, -6], [0, 27], [-18, -6]]),
  star: poly(Array.from({ length: 10 }, (_, i): Point => {
    const r = i % 2 === 0 ? 30 : 14;
    return [r * Math.sin((Math.PI * i) / 5), -r * Math.cos((Math.PI * i) / 5)];
  })),
  egg: [
    { a: [0, -28], b: [20, 4], c: [[11, -28], [20, -12]] },
    { a: [20, 4], b: [0, 24], c: [[20, 16], [11, 24]] },
    { a: [0, 24], b: [-20, 4], c: [[-11, 24], [-20, 16]] },
    { a: [-20, 4], b: [0, -28], c: [[-20, -12], [-11, -28]] },
  ],
};

export const POOLS = {
  /** Straight edges only, so corners only. */
  straight: ["triangle", "square", "rectangle", "pentagon", "hexagon", "house", "trapezoid", "ell", "arrow", "kite", "star"],
  /** Curved edges only, so no corner. */
  round: ["circle", "oval", "egg", "blob"],
  /** Curved edges and at least one corner. */
  mixed: ["semicircle", "quarter", "drop", "leaf", "arch", "dshape", "oneRound", "twoRound", "bite", "heart"],
};
const EASY = ["triangle", "square", "rectangle", "pentagon", "hexagon", "house"];

// Whole numbers only: French number formatting would turn a decimal point in the path into a comma.
const xy = (p: Point): string => `${Math.round(p[0])} ${Math.round(p[1])}`;
const pathOf = (edges: Edge[]): string =>
  `M${xy(edges[0]!.a)} ${edges.map((e) => (e.c ? `C${xy(e.c[0])} ${xy(e.c[1])} ${xy(e.b)}` : `L${xy(e.b)}`)).join(" ")}Z`;

export const outlineOf = (rng: Rng, name: string): Edge[] => (name === "blob" ? pebble(rng) : (EXTRA[name] ?? SHAPES[name]!));

/** What the outline itself says: a corner, a curved edge, a straight edge. */
export function traits(edges: Edge[]): { corner: boolean; curve: boolean; straight: boolean } {
  return {
    corner: spotsOf(edges).some((s) => s.kind === "corner"),
    curve: edges.some((e) => e.c !== undefined),
    straight: edges.some((e) => e.c === undefined),
  };
}

/** The hoop a shape belongs in. */
export function homeOf(s: Pick<HoopShape, "corner" | "curve">, overlap: boolean): HoopId {
  if (!overlap) return s.corner ? "corner" : "none";
  return s.corner && s.curve ? "both" : s.corner ? "corner" : "curve";
}

/** Judges where the shapes were put; a wrong answer names the first kind of slip found. */
export function judgeHoops(shapes: HoopShape[], placed: Record<string, HoopId>, overlap: boolean): HoopVerdict {
  const wrong = shapes.filter((s) => placed[s.id] !== homeOf(s, overlap));
  if (wrong.length === 0) return "ok";
  if (overlap) {
    if (wrong.some((s) => homeOf(s, true) === "both")) return "half";
    return wrong.some((s) => placed[s.id] === "both") ? "extra" : "swapped";
  }
  if (wrong.some((s) => s.corner && s.curve)) return "curvy";
  if (wrong.some((s) => !s.corner && s.straight)) return "side";
  return wrong.some((s) => s.corner) ? "pointy" : "round";
}

/** The names of one round's shapes. */
function namesFor(rng: Rng, tier: number): string[] {
  const take = (pool: string[], n: number): string[] => shuffle(rng, pool).slice(0, n);
  if (tier === 1) {
    const k = ri(rng, 1, 3);
    return [...take(EASY, k), ...take(POOLS.round, 4 - k)];
  }
  if (tier === 2) {
    const mixed = ri(rng, 1, 2);
    const straight = ri(rng, 1, 2);
    return [...take(POOLS.mixed, mixed), ...take(POOLS.straight, straight), ...take([...POOLS.round, "stadium"], 6 - mixed - straight)];
  }
  const straight = ri(rng, 1, 3);
  const mixed = ri(rng, 1, Math.min(3, 5 - straight));
  return [...take(POOLS.straight, straight), ...take(POOLS.mixed, mixed), ...take([...POOLS.round, "stadium"], 6 - straight - mixed)];
}

const WORDS = ["shape", "tray", "picked", "moved", "board", "done"];

export function hoopsRound(rng: Rng, l: Level): Ask {
  const tier = Math.min(Math.max(l.tier, 1), 3);
  const overlap = tier === 3;
  const shapes: HoopShape[] = shuffle(rng, namesFor(rng, tier)).map((name, i) => {
    const edges = outlineOf(rng, name);
    const angle = tier === 1 ? 0 : pick(rng, [0, 45, 90, 135, 180, 225, 270, 315]);
    return { id: `h${i + 1}`, name, path: pathOf(place(edges, angle)), ...traits(edges), colour: ri(rng, 0, 4) };
  });
  const ids: HoopId[] = overlap ? ["corner", "both", "curve"] : ["corner", "none"];
  const verdicts: HoopVerdict[] = overlap ? ["ok", "half", "extra", "swapped"] : tier === 1 ? ["ok", "pointy", "round"] : ["ok", "curvy", "side", "pointy", "round"];

  return {
    game: "hoops",
    payload: {
      shapes,
      overlap,
      hoops: ids.map((id) => ({ id, name: `§hoop.${id}` })),
      words: Object.fromEntries(WORDS.map((k) => [k, `§hoop.w.${k}`])),
    },
    correctId: "ok",
    options: verdicts.map((v) => ({ id: v, label: `§hoop.v.${v}` })),
    prompt: overlap ? "hoops3" : "hoops",
    vars: {},
    title: "geo.hoops",
    misconception: Object.fromEntries(verdicts.filter((v) => v !== "ok").map((v) => [v, v])),
  };
}
