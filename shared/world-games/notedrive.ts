import { shuffle, type Rng } from "@learncoreskills/activity-kit";

import { ri, type Ask, type Level, type Opt } from "./common.js";

// Drive the Robot (give a short route, Wayfinder Reach K): the child steers a robot to Teddy with "forward", "turn left"
// and "turn right". Every press is written into a note, then a friend's robot follows the note from the start.
// "Left" and "right" are the robot's own, seen from its nose. A turn does not move the robot.
// Tier 1: the robot moves at each press; it looks up; one turn.
// Tier 2: the robot waits for the note; it looks right, down or left; one turn.
// Tier 3: the robot waits; it looks any way; rocks block every route with fewer than two turns.

export type Move = "F" | "L" | "R";
export type NoteVerdict = "right" | "bump" | "noturn" | "turnway" | "passed" | "short" | "other";
export type Spot = [number, number];
export type Garden = { start: Spot; heading: number; goal: Spot; rocks: Spot[] };

export const NOTE_SIZE = 5;
/** The most presses a note holds. */
export const NOTE_MAX = 16;
const SLIPS: readonly NoteVerdict[] = ["bump", "noturn", "turnway", "passed", "short", "other"];
/** 0 up, 1 right, 2 down, 3 left on screen. */
const STEP: readonly (readonly [number, number])[] = [[0, -1], [1, 0], [0, 1], [-1, 0]];

const same = (a: Spot, b: Spot): boolean => a[0] === b[0] && a[1] === b[1];
const free = (g: Garden, [x, y]: Spot): boolean =>
  x >= 0 && y >= 0 && x < NOTE_SIZE && y < NOTE_SIZE && !g.rocks.some((r) => same(r, [x, y]));
const turned = (heading: number, move: "L" | "R"): number => (heading + (move === "L" ? 3 : 1)) % 4;

/** Where the robot is and looks at the start and after each move; it stops for good at a rock or the edge. */
export function runNote(g: Garden, moves: readonly Move[]): { frames: { at: Spot; heading: number }[]; bumped: boolean } {
  let at = g.start;
  let heading = g.heading;
  const frames = [{ at, heading }];
  for (const m of moves) {
    if (m === "F") {
      const next: Spot = [at[0] + STEP[heading]![0], at[1] + STEP[heading]![1]];
      if (!free(g, next)) return { frames, bumped: true };
      at = next;
    } else heading = turned(heading, m);
    frames.push({ at, heading });
  }
  return { frames, bumped: false };
}

const arrives = (g: Garden, moves: readonly Move[]): boolean => {
  const run = runNote(g, moves);
  return !run.bumped && same(run.frames.at(-1)!.at, g.goal);
};

/** What following the child's note does. */
export function judgeNote(g: Garden, moves: readonly Move[]): NoteVerdict {
  const run = runNote(g, moves);
  if (run.bumped) return "bump";
  if (same(run.frames.at(-1)!.at, g.goal)) return "right";
  if (moves.every((m) => m === "F")) return "noturn";
  const flip = (m: Move): Move => (m === "L" ? "R" : m === "R" ? "L" : "F");
  if (arrives(g, moves.map(flip)) || moves.some((m, i) => m !== "F" && arrives(g, moves.map((o, j) => (i === j ? flip(o) : o))))) return "turnway";
  if (run.frames.some((f) => same(f.at, g.goal))) return "passed";
  if ([1, 2, 3, 4].some((n) => arrives(g, [...moves, ...Array<Move>(n).fill("F")]))) return "short";
  return "other";
}

/** The note with the fewest turns, then the fewest presses; undefined when Teddy cannot be reached. */
export function solveNote(g: Garden): Move[] | undefined {
  const key = (at: Spot, h: number): string => `${String(at[0])},${String(at[1])},${String(h)}`;
  const cost = (moves: readonly Move[]): number => moves.filter((m) => m !== "F").length * 100 + moves.length;
  const seen = new Set<string>();
  const queue: { at: Spot; heading: number; moves: Move[] }[] = [{ at: g.start, heading: g.heading, moves: [] }];
  while (queue.length > 0) {
    queue.sort((a, b) => cost(a.moves) - cost(b.moves));
    const s = queue.shift()!;
    if (same(s.at, g.goal)) return s.moves;
    if (seen.has(key(s.at, s.heading))) continue;
    seen.add(key(s.at, s.heading));
    for (const m of ["F", "L", "R"] as const) {
      const moves: Move[] = [...s.moves, m];
      const run = runNote(g, moves);
      if (!run.bumped) queue.push({ ...run.frames.at(-1)!, moves });
    }
  }
  return undefined;
}

export const turnsIn = (moves: readonly Move[]): number => moves.filter((m) => m !== "F").length;

function garden(rng: Rng, tier: number): Garden {
  const turnCount = tier >= 3 ? 2 : 1;
  for (;;) {
    const heading = tier <= 1 ? 0 : ri(rng, tier === 2 ? 1 : 0, 3);
    const moves: Move[] = [];
    const forward = (hi: number): void => {
      moves.push(...Array<Move>(ri(rng, 1, hi)).fill("F"));
    };
    forward(3);
    for (let t = 0; t < turnCount; t++) {
      moves.push(rng() < 0.5 ? "L" : "R");
      forward(tier <= 1 || (tier >= 3 && t === 0) ? 2 : 3);
    }
    const open: Garden = { start: [0, 0], heading, goal: [0, 0], rocks: [] };
    // Walk the route on an endless floor first, then slide it onto the board.
    let at: Spot = [0, 0];
    let h = heading;
    const path: Spot[] = [at];
    for (const m of moves) {
      if (m === "F") {
        at = [at[0] + STEP[h]![0], at[1] + STEP[h]![1]];
        path.push(at);
      } else h = turned(h, m);
    }
    const xs = path.map((p) => p[0]);
    const ys = path.map((p) => p[1]);
    // Two straight stretches the same way can be wider than the board: roll again.
    if (Math.max(...xs) - Math.min(...xs) >= NOTE_SIZE || Math.max(...ys) - Math.min(...ys) >= NOTE_SIZE) continue;
    const dx = ri(rng, -Math.min(...xs), NOTE_SIZE - 1 - Math.max(...xs));
    const dy = ri(rng, -Math.min(...ys), NOTE_SIZE - 1 - Math.max(...ys));
    const slid = path.map(([x, y]): Spot => [x + dx, y + dy]);
    const g: Garden = { ...open, start: slid[0]!, goal: slid.at(-1)! };
    if (tier < 3) return g;
    const off: Spot[] = [];
    for (let x = 0; x < NOTE_SIZE; x++) for (let y = 0; y < NOTE_SIZE; y++) if (!slid.some((p) => same(p, [x, y]))) off.push([x, y]);
    const walled: Garden = { ...g, rocks: shuffle(rng, off).slice(0, 3) };
    const best = solveNote(walled);
    if (best !== undefined && turnsIn(best) === 2) return walled;
  }
}

export function noteDrive(rng: Rng, l: Level): Ask {
  // The first draws of neighbouring small seeds come out alike, so two are thrown away before the case is chosen.
  rng();
  rng();
  const live = l.tier <= 1;
  const options: Opt[] = shuffle(rng, ["right", ...SLIPS]).map((id) => ({ id, label: `§note.v.${id}` }));
  return {
    game: "notedrive",
    payload: {
      ...garden(rng, l.tier),
      live,
      words: {
        board: "§note.board",
        robot: "§note.robot",
        teddy: "§note.teddy",
        rock: "§note.rock",
        row: "§note.row",
        column: "§note.column",
        looks: ["§note.look0", "§note.look1", "§note.look2", "§note.look3"],
        forward: "§note.forward",
        forwardBy: "§note.forwardBy",
        left: "§note.left",
        right: "§note.right",
        note: "§note.note",
        empty: "§note.empty",
        hear: "§note.hear",
        give: "§note.give",
        bump: "§note.bumped",
        given: "§note.given",
        lang: "§note.lang",
      },
    },
    correctId: "right",
    options,
    prompt: live ? "driveNote" : l.tier === 2 ? "writeNote" : "rockNote",
    vars: {},
    misconception: Object.fromEntries(SLIPS.map((s) => [s, s])),
  };
}
