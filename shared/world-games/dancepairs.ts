import type { Rng } from "@learncoreskills/activity-kit";

import { byTier, pick, ri, tagWrong, type Ask, type Level } from "./common.js";

/**
 * Dance Partners: cave friends dance two by two. Tier 1 pairs 2 to 5 and says whether one is alone; tier 2 pairs 5
 * to 8 and says how many pairs and whether one is alone; tier 3 goes the other way, up to 10: build "3 pairs and 1
 * alone" and say how many dancers that is. The game sends a verdict: `right`, or the name of the slip.
 */
export type DanceMode = "judge" | "count" | "build";

export interface DanceTask {
  mode: DanceMode;
  /** How many dancers wait at the edge (in `build`, a crowd with more than are needed). */
  n: number;
  /** `build` only: the card's pairs and dancers alone. */
  pairs: number;
  left: number;
}

/** What the child made and said: full spots and single dancers on the floor, then the answers tapped. */
export interface DanceReply {
  pairs: number;
  alone: number;
  saidPairs?: number;
  saidAlone?: boolean;
  saidTotal?: number;
}

export function judgeDance(task: DanceTask, reply: DanceReply): string {
  if (task.mode === "build") {
    if (reply.pairs !== task.pairs) return "build-pairs";
    if (reply.alone !== task.left) return "build-alone";
    return reply.saidTotal === task.pairs * 2 + task.left ? "right" : "build-total";
  }
  if (task.mode === "count" && reply.saidPairs !== Math.floor(task.n / 2)) return reply.saidPairs === task.n ? "counted-dancers" : "pairs-off";
  const alone = task.n % 2 === 1;
  if (reply.saidAlone === alone) return "right";
  return alone ? "missed-alone" : "saw-alone";
}

const FACES = ["🦇", "🐭", "🦎", "🐸"] as const;
/** Dance spots on the floor, two places each. */
export const DANCE_SPOTS = 5;

/** Dancers to pair in the forward tiers. */
const SIZES = { judge: [2, 3, 4, 5], count: [5, 6, 7, 8] } as const;
/** Cards to build, as [pairs, alone]: totals 5 to 10, three with a dancer alone and three without. */
const BUILDS: readonly (readonly [number, number])[] = [[3, 0], [3, 1], [4, 0], [4, 1], [5, 0], [2, 1]];

export function dancePairs(rng: Rng, { tier }: Level): Ask {
  const mode: DanceMode = byTier(tier, "judge", "count", "build");
  // One draw from 0..999, folded onto the tier's list, so that neighbouring seeds (whose first draws are close) give
  // different rounds. Each list is half even totals, half odd.
  const draw = ri(rng, 0, 999);
  let n = DANCE_SPOTS * 2;
  let pairs = 0;
  let left = 0;
  if (mode === "build") [pairs, left] = BUILDS[draw % BUILDS.length]!;
  else n = SIZES[mode][draw % SIZES[mode].length]!;
  // Tier 1 stands in a straight line; later the dancers stand higgledy-piggledy.
  const nudge = Array.from({ length: n }, () => (mode === "count" ? ri(rng, -14, 14) : 0));

  const slips = mode === "build" ? ["build-pairs", "build-alone", "build-total"] : [n % 2 === 1 ? "missed-alone" : "saw-alone", ...(mode === "count" ? ["counted-dancers", "pairs-off"] : [])];
  const words = Object.fromEntries(
    ["floor", "waiting", "dancer", "spot", "place", "yesAlone", "noAlone", "howMany", "pairsName", "anyAlone", "yes", "no", "total", "totalName", "check", "cardPairs", "cardAlone", "card"].map((k) => [k, `§dp.${k}`]),
  );
  const question: Ask = {
    game: "dancepairs",
    payload: { mode, n, pairs, left, face: pick(rng, FACES), nudge, words },
    correctId: "right",
    options: ["right", ...slips].map((id) => ({ id, label: `§dp.v.${id.replace(/-/g, "_")}` })),
    prompt: mode === "build" ? `dancepairs.build${String(left)}` : `dancepairs.${mode}`,
    vars: mode === "build" ? { pairs } : {},
    title: "nt.dancepairs",
  };
  return tagWrong(question, slips.map((s): [string, string] => [s, s]));
}
