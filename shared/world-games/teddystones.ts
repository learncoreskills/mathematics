import { shuffle, type Rng } from "@learncoreskills/activity-kit";

import { pick, ri, type Ask, type Level, type Opt } from "./common.js";

// Teddy's Stepping Stones (follow a route, Wayfinder Reach K): the calls of a route are spoken ("forward 2", "turn
// left") and the child does each one: a tap on a neighbouring stone is one hop, a turn button spins Teddy where he
// stands. Teddy's nose shows which way forward is. No goal is shown, so only following the calls gets it right.
// Calls always come one at a time.
// Tier 1: one turn, forward 1-2, Teddy starts looking up, paw prints and dots on the call.
// Tier 2: forward 1-3, Teddy starts looking any way, no dots. Tier 3: two turns (five calls).
// Tier 4: no paw prints, and Teddy starts looking down or sideways, never up.

export type TurnSide = "left" | "right";
/** One thing the child does: a hop to a neighbour (0 up, 1 right, 2 down, 3 left on screen) or a turn on the spot. */
export type StoneMove = 0 | 1 | 2 | 3 | TurnSide;
export type StoneCall = { kind: "forward" | TurnSide; n: number };
export type StoneVerdict = "right" | "count" | "ahead" | "side" | "once" | "mix";

export const STONE_SIZE = 5;
export const STONE_STEP: readonly (readonly [number, number])[] = [[0, -1], [1, 0], [0, 1], [-1, 0]];
const SLIPS: readonly StoneVerdict[] = ["count", "ahead", "side", "once", "mix"];

export const turned = (heading: number, side: TurnSide): number => (heading + (side === "left" ? 3 : 1)) % 4;
export const stoneName = (word: string, x: number, y: number): string => `${word} ${"ABCDE"[x]!}${String(y + 1)}`;

/** The moves each call asks for, starting with Teddy looking `heading`. */
export function stoneMoves(calls: readonly StoneCall[], heading: number): StoneMove[][] {
  let h = heading;
  return calls.map((c): StoneMove[] => {
    if (c.kind === "forward") return Array.from({ length: c.n }, () => h as StoneMove);
    h = turned(h, c.kind);
    return [c.kind];
  });
}

const same = (a: readonly StoneMove[], b: readonly StoneMove[]): boolean => a.length === b.length && a.every((m, i) => m === b[i]);

/** The slip inside one call done on its own. */
function callSlip(want: readonly StoneMove[], got: readonly StoneMove[]): StoneVerdict {
  const first = want[0]!;
  if (typeof first === "number") {
    if (got.some((m) => typeof m !== "number")) return "mix";
    return got.some((m) => m !== first) ? "ahead" : "count";
  }
  if (got.some((m) => typeof m === "number")) return "mix";
  return got.length === 1 ? "side" : "once";
}

/** `done` holds one list of moves per call; the first call done wrongly names the slip. */
export function judgeStones(calls: readonly StoneCall[], heading: number, done: readonly (readonly StoneMove[])[]): StoneVerdict {
  const want = stoneMoves(calls, heading);
  for (const [i, call] of want.entries()) {
    const got = done[i] ?? [];
    if (!same(call, got)) return callSlip(call, got);
  }
  return done.length > want.length ? "count" : "right";
}

export function teddyStones(rng: Rng, l: Level): Ask {
  // The first draws of neighbouring small seeds come out alike, so two are thrown away before the case is chosen.
  rng();
  rng();
  const tier = l.tier;
  const heading = tier <= 1 ? 0 : ri(rng, tier >= 4 ? 1 : 0, 3);
  const longest = tier <= 1 ? 2 : 3;
  const turns: TurnSide[] = Array.from({ length: tier >= 3 ? 2 : 1 }, () => pick(rng, ["left", "right"] as const));
  let calls: StoneCall[];
  let xs: number[];
  let ys: number[];
  const span = (v: number[]): number => Math.max(...v) - Math.min(...v);
  do {
    const legs = Array.from({ length: turns.length + 1 }, () => ri(rng, 1, longest));
    calls = legs.flatMap((n, i): StoneCall[] => [...(i > 0 ? [{ kind: turns[i - 1]!, n: 0 }] : []), { kind: "forward", n }]);
    xs = [0];
    ys = [0];
    for (const m of stoneMoves(calls, heading).flat()) {
      if (typeof m !== "number") continue;
      xs.push(xs[xs.length - 1]! + STONE_STEP[m]![0]);
      ys.push(ys[ys.length - 1]! + STONE_STEP[m]![1]);
    }
  } while (calls.every((c) => c.n < 2) || span(xs) >= STONE_SIZE || span(ys) >= STONE_SIZE);
  const start: [number, number] = [
    ri(rng, -Math.min(...xs), STONE_SIZE - 1 - Math.max(...xs)),
    ri(rng, -Math.min(...ys), STONE_SIZE - 1 - Math.max(...ys)),
  ];
  const options: Opt[] = shuffle(rng, ["right", ...SLIPS]).map((id) => ({ id, label: `§rt.v.${id}` }));
  return {
    game: "teddystones",
    payload: {
      start,
      heading,
      prints: tier <= 3,
      dots: tier <= 1,
      calls: calls.map((c) => ({ ...c, text: c.kind === "forward" ? `§rt.fwd${String(c.n)}` : `§rt.${c.kind}` })),
      words: {
        stones: "§rt.stones",
        stone: "§rt.stone",
        teddy: "§rt.teddy",
        looks: ["§rt.look0", "§rt.look1", "§rt.look2", "§rt.look3"],
        left: "§rt.left",
        right: "§rt.right",
        next: "§rt.next",
        hear: "§rt.hear",
        call: "§rt.call",
        lang: "§rt.lang",
      },
    },
    correctId: "right",
    options,
    prompt: "stonesStep",
    vars: {},
    misconception: Object.fromEntries(SLIPS.map((s) => [s, s])),
  };
}
