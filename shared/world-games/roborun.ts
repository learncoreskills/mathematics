import { shuffle, type Rng } from "@learncoreskills/activity-kit";

import { ri, type Ask, type Level, type Opt } from "./common.js";

// Robot's Honey Run (follow a short route, Wayfinder Reach K): arrow cards such as "forward 3", "turn left" are all
// shown before anything moves. The child follows them in their head and puts the honey on the square where the robot
// will stop; only then does the robot run. "Left" and "right" are the robot's own, seen from its nose.
// Tier 1: robot looks up; forward 2-3, one turn, forward 1-2; a dot per step.
// Tier 2: robot looks right, down or left; forward 1-3, one turn, forward 1-3; no dots.
// Tier 3: robot looks any way; two turns (five cards).

export type RunTurn = "left" | "right";
export type RunCard = { kind: "forward" | RunTurn; n: number };
export type RunVerdict = "right" | "turnway" | "noturn" | "early" | "count" | "other";
export type Square = [number, number];

export const RUN_SIZE = 5;
/** 0 up, 1 right, 2 down, 3 left on screen. */
export const RUN_STEP: readonly (readonly [number, number])[] = [[0, -1], [1, 0], [0, 1], [-1, 0]];
const SLIPS: readonly RunVerdict[] = ["turnway", "noturn", "early", "count", "other"];

export const runTurned = (heading: number, side: RunTurn): number => (heading + (side === "left" ? 3 : 1)) % 4;
export const squareName = (word: string, x: number, y: number): string => `${word} ${"ABCDE"[x]!}${String(y + 1)}`;

/** Where the robot is and looks after the start and after each hop or turn. */
export function runFrames(start: Square, heading: number, cards: readonly RunCard[]): { at: Square; heading: number }[] {
  let [x, y] = start;
  let h = heading;
  const frames: { at: Square; heading: number }[] = [{ at: [x, y], heading: h }];
  for (const c of cards) {
    if (c.kind !== "forward") {
      h = runTurned(h, c.kind);
      frames.push({ at: [x, y], heading: h });
      continue;
    }
    for (let i = 0; i < c.n; i++) {
      x += RUN_STEP[h]![0];
      y += RUN_STEP[h]![1];
      frames.push({ at: [x, y], heading: h });
    }
  }
  return frames;
}

export function runEnd(start: Square, heading: number, cards: readonly RunCard[]): Square {
  return runFrames(start, heading, cards).at(-1)!.at;
}

/** Which way of following the cards leads to the chosen square. */
export function judgeRun(start: Square, heading: number, cards: readonly RunCard[], chosen: Square): RunVerdict {
  const is = (s: Square): boolean => s[0] === chosen[0] && s[1] === chosen[1];
  const end = runEnd(start, heading, cards);
  if (is(end)) return "right";

  // One or more turns taken to the other side.
  const turnAt = cards.flatMap((c, i) => (c.kind === "forward" ? [] : [i]));
  for (let mask = 1; mask < 1 << turnAt.length; mask++) {
    const flipped = cards.map((c, i): RunCard => {
      const k = turnAt.indexOf(i);
      if (k < 0 || (mask & (1 << k)) === 0) return c;
      return { kind: c.kind === "left" ? "right" : "left", n: 0 };
    });
    if (is(runEnd(start, heading, flipped))) return "turnway";
  }
  // Every hop made straight ahead, as if there were no turn cards.
  if (is(runEnd(start, heading, cards.filter((c) => c.kind === "forward")))) return "noturn";
  // Stopped before the last card.
  if (cards.some((_, i) => i > 0 && is(runEnd(start, heading, cards.slice(0, i))))) return "early";
  if (Math.abs(chosen[0] - end[0]) + Math.abs(chosen[1] - end[1]) === 1) return "count";
  return "other";
}

export function roboRun(rng: Rng, l: Level): Ask {
  // The first draws of neighbouring small seeds come out alike, so two are thrown away before the case is chosen.
  rng();
  rng();
  const tier = l.tier;
  const heading = tier <= 1 ? 0 : ri(rng, tier === 2 ? 1 : 0, 3);
  const turnCount = tier >= 3 ? 2 : 1;
  const side = (): RunTurn => (rng() < 0.5 ? "left" : "right");
  const forward = (lo: number, hi: number): RunCard => ({ kind: "forward", n: ri(rng, lo, hi) });
  const turns = Array.from({ length: turnCount }, side);

  let cards: RunCard[];
  let xs: number[];
  let ys: number[];
  const span = (v: number[]): number => Math.max(...v) - Math.min(...v);
  do {
    cards = [tier <= 1 ? forward(2, 3) : forward(1, 3)];
    for (const t of turns) cards.push({ kind: t, n: 0 }, forward(1, tier <= 1 ? 2 : 3));
    const path = runFrames([0, 0], heading, cards);
    xs = path.map((f) => f.at[0]);
    ys = path.map((f) => f.at[1]);
  } while (span(xs) >= RUN_SIZE || span(ys) >= RUN_SIZE);
  const start: Square = [
    ri(rng, -Math.min(...xs), RUN_SIZE - 1 - Math.max(...xs)),
    ri(rng, -Math.min(...ys), RUN_SIZE - 1 - Math.max(...ys)),
  ];

  const options: Opt[] = shuffle(rng, ["right", ...SLIPS]).map((id) => ({ id, label: `§run.v.${id}` }));
  return {
    game: "roborun",
    payload: {
      start,
      heading,
      dots: tier <= 1,
      cards: cards.map((c) => ({ ...c, text: c.kind === "forward" ? `§run.fwd${String(c.n)}` : `§run.${c.kind}` })),
      words: {
        board: "§run.board",
        cards: "§run.cards",
        square: "§run.square",
        robot: "§run.robot",
        honey: "§run.honey",
        looks: ["§run.look0", "§run.look1", "§run.look2", "§run.look3"],
        hear: "§run.hear",
        ran: "§run.ran",
        lang: "§run.lang",
      },
    },
    correctId: "right",
    options,
    prompt: "honeyRun",
    vars: {},
    misconception: Object.fromEntries(SLIPS.map((s) => [s, s])),
  };
}
