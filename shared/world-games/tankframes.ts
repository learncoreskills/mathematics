import { shuffle, type Rng } from "@learncoreskills/activity-kit";

import type { Ask, Level } from "./common.js";

// Tank Ten Frames (make ten to add, Zoomia): two fuel tanks with ten places each. The child fills tank A up to 10 with
// cans from tank B, then finishes `a + b = 10 + rest = total`. Tier 1: tank A holds 9 or 8 and the cans really move.
// Tier 2: the empty places are scattered and the cans are only marked, so tank A never shows the result. Tier 3: tank B
// is closed and often holds more than A, so the child splits its number without seeing the cans.

export type TankPair = readonly [number, number];
export type TankMode = "move" | "mark" | "pump";

const TIER1: TankPair[] = [[9, 3], [9, 4], [9, 5], [9, 6], [8, 4], [8, 5]];
const TIER2: TankPair[] = [[8, 6], [8, 7], [7, 4], [7, 5], [7, 6], [6, 5], [6, 6]];
const TIER3: TankPair[] = [
  [4, 7], [4, 8], [4, 9], [5, 6], [5, 7], [5, 8], [6, 7], [6, 8], [6, 9], [7, 8], [7, 9], [8, 9],
];

export const tankPairs = (tier: number): TankPair[] => (tier <= 1 ? TIER1 : tier === 2 ? TIER2 : TIER3);

export type TankVerdict = "right" | "short" | "over" | "whole" | "rest" | "total";

/** Judges the child's work: cans sent to tank A, cans said to stay in tank B, and the finished total. */
export function judgeTank([a, b]: TankPair, sent: number, rest: number, total: number): TankVerdict {
  const gap = 10 - a;
  if (sent < gap) return "short";
  if (sent > gap) return "over";
  if (rest !== b - gap) return rest === b ? "whole" : "rest";
  return total === a + b ? "right" : "total";
}

export function tankFrames(rng: Rng, l: Level): Ask {
  // A full shuffle rather than one draw: neighbouring seeds then seldom land on the same sum.
  const [a, b] = shuffle(rng, tankPairs(l.tier))[0]!;
  const mode: TankMode = l.tier <= 1 ? "move" : l.tier === 2 ? "mark" : "pump";
  const places = Array.from({ length: 10 }, (_, i) => i);
  const holes = mode === "move" ? places.slice(a) : shuffle(rng, places).slice(0, 10 - a).sort((x, y) => x - y);
  const slips: TankVerdict[] = ["short", "over", "whole", "rest", "total"];
  const words = ["tankA", "tankB", "cans", "cell", "back", "pump", "stay", "all", "closed"];
  return {
    game: "tankframes",
    payload: {
      a,
      b,
      mode,
      holes,
      words: Object.fromEntries(words.map((w) => [w, `§tankframes.${w}`])),
    },
    correctId: "right",
    options: ["right", ...slips].map((id) => ({ id, label: `§tankframes.${id}` })),
    prompt: mode === "move" ? "tankMove" : mode === "mark" ? "tankMark" : "tankPump",
    vars: { a, b },
    misconception: Object.fromEntries(slips.map((id) => [id, id])),
  };
}
