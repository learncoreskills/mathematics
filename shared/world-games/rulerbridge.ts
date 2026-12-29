import { shuffle, type Rng } from "@learncoreskills/activity-kit";

import { byTier, pick, ri, type Ask, type Level } from "./common.js";

// Ruler Bridge (draw a straight line with a ruler): slide and turn a ruler until its edge touches two posts,
// then run the pencil along the edge from one post to the other.
// Tier 1: two posts, a line that is level or slightly tilted.
// Tier 2: a steep line, among two other posts.
// Tier 3: three posts, two straight bridges that meet at the middle post.

export interface Point {
  x: number;
  y: number;
}
/** The ruler: the middle of its drawing edge, and the edge's direction in degrees (clockwise, above -90 up to 90). */
export interface Ruler extends Point {
  a: number;
}
export interface Stroke {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
}
export type BridgeSlip = "crooked" | "short" | "long" | "wrongpost" | "missing";

export const BOARD = { w: 400, h: 300 };
/** Half the length of the ruler's edge. */
export const HALF = 160;
export const STEP = 10;
export const TURN = 15;
/** How far a line's end may be from the middle of a post. */
export const END_TOL = 10;
export const RULER_START: Ruler = { x: 200, y: 260, a: 0 };

const rad = (deg: number): number => (deg * Math.PI) / 180;
export const normalAngle = (a: number): number => ((((a + 89) % 180) + 180) % 180) - 89;

/** The point of the ruler's edge at distance `t` from its middle. */
export const edgePoint = (r: Ruler, t: number): Point => ({ x: r.x + t * Math.cos(rad(r.a)), y: r.y + t * Math.sin(rad(r.a)) });

export function strokeOn(r: Ruler, from: number, to: number): Stroke {
  const p = edgePoint(r, from);
  const q = edgePoint(r, to);
  return { x1: p.x, y1: p.y, x2: q.x, y2: q.y };
}

const near = (x: number, y: number, p: Point): boolean => Math.hypot(x - p.x, y - p.y) <= END_TOL;
const joins = (s: Stroke, a: Point, b: Point): boolean =>
  (near(s.x1, s.y1, a) && near(s.x2, s.y2, b)) || (near(s.x1, s.y1, b) && near(s.x2, s.y2, a));

/** "right" when every asked pair of posts is joined end to end and nothing else is drawn; else the first slip. */
export function judgeBridges(strokes: readonly Stroke[], posts: readonly Point[], pairs: readonly (readonly [number, number])[]): BridgeSlip | "right" {
  const open = pairs.filter(([i, j]) => !strokes.some((s) => joins(s, posts[i]!, posts[j]!)));
  const stray = strokes.find((s) => !pairs.some(([i, j]) => joins(s, posts[i]!, posts[j]!)));
  if (stray === undefined) return open.length === 0 ? "right" : "missing";
  if (posts.some((a, i) => posts.some((b, j) => i < j && joins(stray, a, b)))) return "wrongpost";
  for (const [i, j] of open) {
    const a = posts[i]!;
    const b = posts[j]!;
    const len = Math.hypot(b.x - a.x, b.y - a.y);
    const ux = (b.x - a.x) / len;
    const uy = (b.y - a.y) / len;
    const ends = [
      [stray.x1, stray.y1],
      [stray.x2, stray.y2],
    ].map(([x, y]) => ({ along: (x! - a.x) * ux + (y! - a.y) * uy, off: Math.abs((y! - a.y) * ux - (x! - a.x) * uy) }));
    if (ends.some((e) => e.off > END_TOL)) continue;
    return ends.some((e) => e.along < -END_TOL || e.along > len + END_TOL) ? "long" : "short";
  }
  return "crooked";
}

/** For each asked pair: where to put the ruler, and where the pencil starts and stops. */
export function solveBridges(posts: readonly Point[], pairs: readonly (readonly [number, number])[]): { ruler: Ruler; from: number; to: number }[] {
  return pairs.map(([i, j]) => {
    const a = posts[i]!;
    const b = posts[j]!;
    const angle = normalAngle(Math.round((Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI / TURN) * TURN);
    const ruler: Ruler = { x: Math.round((a.x + b.x) / 2 / STEP) * STEP, y: Math.round((a.y + b.y) / 2 / STEP) * STEP, a: angle };
    const along = (p: Point): number => Math.round(((p.x - ruler.x) * Math.cos(rad(angle)) + (p.y - ruler.y) * Math.sin(rad(angle))) / STEP) * STEP;
    return { ruler, from: along(a), to: along(b) };
  });
}

const inside = (p: Point): boolean => p.x >= 30 && p.x <= 370 && p.y >= 40 && p.y <= 235;
const step = (p: Point, deg: number, len: number): Point => ({
  x: Math.round((p.x + len * Math.cos(rad(deg))) * 10) / 10,
  y: Math.round((p.y + len * Math.sin(rad(deg))) * 10) / 10,
});

const GENTLE = [0, 15, -15, 30, -30];
const STEEP = [45, -45, 60, -60, 75, -75, 90];

function onePair(rng: Rng, angles: readonly number[]): [Point, Point] {
  const deg = pick(rng, angles);
  for (;;) {
    const mid = { x: ri(rng, 100, 300), y: ri(rng, 70, 210) };
    const half = ri(rng, 8, 11) * 10;
    const a = step(mid, deg, -half);
    const b = step(mid, deg, half);
    if (inside(a) && inside(b)) return [a, b];
  }
}

/** Two posts that are in nobody's way: well off the asked line and apart from every other post. */
function decoys(rng: Rng, a: Point, b: Point): Point[] {
  const out: Point[] = [];
  const len = Math.hypot(b.x - a.x, b.y - a.y);
  while (out.length < 2) {
    const p = { x: ri(rng, 30, 370), y: ri(rng, 40, 235) };
    const off = Math.abs((p.y - a.y) * (b.x - a.x) - (p.x - a.x) * (b.y - a.y)) / len;
    if (off >= 40 && [a, b, ...out].every((q) => Math.hypot(p.x - q.x, p.y - q.y) >= 70)) out.push(p);
  }
  return out;
}

/** P, Q, R with a clear corner at Q. */
function corner(rng: Rng): [Point, Point, Point] {
  for (;;) {
    const q = { x: ri(rng, 40, 360), y: ri(rng, 50, 225) };
    const deg = ri(rng, 0, 23) * TURN;
    const bend = pick(rng, [60, 75, 90, 105, 120]) * pick(rng, [1, -1]);
    const p = step(q, deg, ri(rng, 15, 18) * 10);
    const r = step(q, deg + bend, ri(rng, 15, 18) * 10);
    if (inside(p) && inside(r)) return [p, q, r];
  }
}

const ICONS = ["crab", "shell", "fish", "star"] as const;
const EMOJI: Record<(typeof ICONS)[number], string> = { crab: "🦀", shell: "🐚", fish: "🐟", star: "⭐" };

export function rulerBridge(rng: Rng, l: Level): Ask {
  const tier = byTier(l.tier, 0, 1, 2);
  let points: Point[];
  if (tier === 0) points = onePair(rng, GENTLE);
  else if (tier === 1) {
    const [a, b] = onePair(rng, STEEP);
    points = [a, b, ...decoys(rng, a, b)];
  } else points = corner(rng);

  const icons = shuffle(rng, [...ICONS]).slice(0, points.length);
  // The posts are listed in a shuffled order, so the asked ones are not always the first.
  const order = shuffle(rng, points.map((_, i) => i));
  const at = (i: number): number => order.indexOf(i);
  const posts = order.map((i) => ({ ...points[i]!, icon: EMOJI[icons[i]!], name: `§rb.${icons[i]!}` }));
  const pairs: [number, number][] =
    tier === 2
      ? [
          [at(0), at(1)],
          [at(1), at(2)],
        ]
      : [[at(0), at(1)]];

  const slips: BridgeSlip[] = ["crooked", "short", "long"];
  if (tier > 0) slips.push("wrongpost");
  if (tier === 2) slips.push("missing");
  const misconception: Record<string, string> = {};
  for (const slip of slips) misconception[slip] = slip;

  return {
    game: "rulerbridge",
    payload: {
      posts,
      pairs,
      words: {
        board: "§rb.board",
        tools: "§rb.tools",
        left: "§rb.left",
        right: "§rb.right",
        up: "§rb.up",
        down: "§rb.down",
        turnLeft: "§rb.turnLeft",
        turnRight: "§rb.turnRight",
        penBack: "§rb.penBack",
        penOn: "§rb.penOn",
        penDown: "§rb.penDown",
        penUp: "§rb.penUp",
        drawn: "§rb.drawn",
      },
    },
    correctId: "right",
    options: ["right", ...slips].map((id) => ({ id, label: `§rb.said.${id}` })),
    prompt: tier === 2 ? "rulerbridge.two" : "rulerbridge.one",
    vars: { a: EMOJI[icons[0]!], b: EMOJI[icons[1]!], ...(tier === 2 && { c: EMOJI[icons[2]!] }) },
    title: "geo.rulerbridge",
    misconception,
  };
}
