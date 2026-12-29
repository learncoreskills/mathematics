import { shuffle, type Rng } from "@learncoreskills/activity-kit";

import { byTier, pick, ri, type Ask, type Level } from "./common.js";

// Pull the String Tight (join two points with a straight line): a tight string is the straight line between two pegs.
// Tier 1: the string is tied to two pegs, level or slightly tilted; pull its middle until it is straight.
// Tier 2: choose the named peg to tie the free end to, then pull the steep line straight.
// Tier 3: choose the peg so that the straight string touches the pearl.

export interface Spot {
  x: number;
  y: number;
}
export interface StringPuzzle {
  mode: "pull" | "join" | "pearl";
  pegs: Spot[];
  /** The peg the string starts on, by place in `pegs`. */
  from: number;
  /** The asked end peg; not given for the pearl, where the pearl decides it. */
  to?: number;
  pearl?: Spot;
  /** How far the loose string's middle hangs from straight, in pull steps (signed, never 0). */
  slack: number;
}
export type StringSlip = "loose" | "wrongpeg" | "missed";

export const BOARD = { w: 400, h: 300 };
/** One pull moves the middle of the string this far. */
export const STEP = 12;
export const MAX_PULL = 7;
/** How near a straight string must pass to the middle of the pearl. */
export const PEARL_TOL = 8;

export const middle = (a: Spot, b: Spot): Spot => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });

/** The unit direction across the line from `a` to `b`: always downwards, or rightwards for an upright line. */
export function across(a: Spot, b: Spot): Spot {
  const len = Math.hypot(b.x - a.x, b.y - a.y);
  const n = { x: -(b.y - a.y) / len, y: (b.x - a.x) / len };
  const flip = n.y < -1e-9 || (Math.abs(n.y) <= 1e-9 && n.x < 0);
  return flip ? { x: -n.x, y: -n.y } : n;
}

/** Distance from `p` to the straight piece from `a` to `b`. */
export function gap(p: Spot, a: Spot, b: Spot): number {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / (dx * dx + dy * dy)));
  return Math.hypot(p.x - a.x - t * dx, p.y - a.y - t * dy);
}

/** The peg the string must end on. */
export function endPeg(puzzle: StringPuzzle): number {
  if (puzzle.to !== undefined) return puzzle.to;
  const start = puzzle.pegs[puzzle.from]!;
  return puzzle.pegs.findIndex((p, i) => i !== puzzle.from && gap(puzzle.pearl!, start, p) <= PEARL_TOL);
}

export function judgeString(puzzle: StringPuzzle, end: number, pull: number): StringSlip | "right" {
  if (end !== endPeg(puzzle)) return puzzle.mode === "pearl" ? "missed" : "wrongpeg";
  return pull === 0 ? "right" : "loose";
}

const dist = (a: Spot, b: Spot): number => Math.hypot(a.x - b.x, a.y - b.y);
const onBoard = (p: Spot): boolean => p.x >= 35 && p.x <= 365 && p.y >= 45 && p.y <= 255;
/** A string between these two can be pulled either way without leaving the board. */
const roomy = (a: Spot, b: Spot): boolean => {
  const m = middle(a, b);
  return m.x >= 100 && m.x <= 300 && m.y >= 100 && m.y <= 200;
};
const toward = (a: Spot, deg: number, len: number): Spot => ({
  x: Math.round(a.x + len * Math.cos((deg * Math.PI) / 180)),
  y: Math.round(a.y + len * Math.sin((deg * Math.PI) / 180)),
});

const GENTLE = [0, 10, -10, 20, -20];
const STEEP = [35, -35, 50, -50, 65, -65, 90];

function twoPegs(rng: Rng): [Spot, Spot] {
  const deg = pick(rng, GENTLE);
  for (;;) {
    const mid = { x: ri(rng, 140, 260), y: ri(rng, 110, 190) };
    const half = ri(rng, 90, 125);
    const a = toward(mid, deg, -half);
    const b = toward(mid, deg, half);
    if (onBoard(a) && onBoard(b) && roomy(a, b)) return rng() < 0.5 ? [a, b] : [b, a];
  }
}

/** A start peg, the right end peg, two other pegs, and for the pearl round a pearl only the right line touches. */
function fourPegs(rng: Rng, withPearl: boolean): { pegs: Spot[]; pearl?: Spot } {
  for (;;) {
    const start = { x: ri(rng, 40, 360), y: ri(rng, 50, 250) };
    const deg = withPearl ? ri(rng, 0, 359) : pick(rng, STEEP) + pick(rng, [0, 180]);
    const end = toward(start, deg, ri(rng, 170, 240));
    if (!onBoard(end) || !roomy(start, end)) continue;
    const t = pick(rng, [0.28, 0.33, 0.38, 0.62, 0.67, 0.72]);
    const pearl = { x: Math.round(start.x + t * (end.x - start.x)), y: Math.round(start.y + t * (end.y - start.y)) };
    const ends = [end];
    for (let tries = 0; tries < 200 && ends.length < 3; tries++) {
      const p = { x: ri(rng, 35, 365), y: ri(rng, 45, 255) };
      const clear =
        dist(start, p) >= 140 &&
        roomy(start, p) &&
        ends.every((q) => dist(p, q) >= 80 && gap(p, start, q) >= 40 && gap(q, start, p) >= 40) &&
        (!withPearl || gap(pearl, start, p) >= 35);
      if (clear) ends.push(p);
    }
    if (ends.length === 3) return { pegs: [start, ...ends], ...(withPearl && { pearl }) };
  }
}

const ICONS = ["boat", "anchor", "crab", "shell"] as const;
const EMOJI: Record<(typeof ICONS)[number], string> = { boat: "⛵", anchor: "⚓", crab: "🦀", shell: "🐚" };

export function stringTight(rng: Rng, l: Level): Ask {
  const mode = byTier<StringPuzzle["mode"]>(l.tier, "pull", "join", "pearl");
  const made: { pegs: Spot[]; pearl?: Spot } = mode === "pull" ? { pegs: twoPegs(rng) } : fourPegs(rng, mode === "pearl");
  // Place 0 is the start and place 1 the right end; the pegs are then listed in a shuffled order.
  const icons = shuffle(rng, [...ICONS]).slice(0, made.pegs.length);
  const order = shuffle(rng, made.pegs.map((_, i) => i));
  const pegs = order.map((i) => ({ ...made.pegs[i]!, icon: EMOJI[icons[i]!], name: `§st.${icons[i]!}` }));
  const slack = ri(rng, 4, 6) * pick(rng, [1, -1]);
  const slips: StringSlip[] = mode === "pull" ? ["loose"] : mode === "join" ? ["loose", "wrongpeg"] : ["loose", "missed"];

  return {
    game: "stringtight",
    payload: {
      mode,
      pegs,
      from: order.indexOf(0),
      ...(mode !== "pearl" && { to: order.indexOf(1) }),
      ...(made.pearl && { pearl: made.pearl }),
      slack,
      words: {
        board: "§st.board",
        pegs: "§st.pegs",
        tie: "§st.tie",
        pull: "§st.pull",
        up: "§st.up",
        down: "§st.down",
        left: "§st.left",
        right: "§st.right",
        pearl: "§st.pearl",
      },
    },
    correctId: "right",
    options: ["right", ...slips].map((id) => ({ id, label: `§st.said.${id}` })),
    prompt: `stringtight.${mode}`,
    vars: { a: EMOJI[icons[0]!], b: EMOJI[icons[1]!] },
    title: "geo.stringtight",
    misconception: Object.fromEntries(slips.map((s) => [s, s])),
  };
}
