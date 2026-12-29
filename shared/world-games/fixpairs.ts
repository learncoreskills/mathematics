import type { Rng } from "@learncoreskills/activity-kit";

import { byTier, pick, ri, tagWrong, type Ask, type Level } from "./common.js";

/**
 * Fix the Pairs: cave creatures sit in two-seat boxes. In every tier the child first says whether one is left over,
 * then may add or send home one creature so nobody is alone. Tier 1 (`tidy`, 3 to 6): either change works, then name
 * the pairs. Tier 2 (`goal`, 5 to 8, the odd one stands outside the boxes): make exactly the number of pairs asked, so
 * only one change is right. Tier 3 (`shift`, 7 to 10, the half box anywhere): the goal is relative (1 more pair, or the
 * same number of pairs), then name the pairs. The game sends a verdict: `right`, or the name of the slip.
 */
export type FixMode = "tidy" | "goal" | "shift";

export interface FixTask {
  mode: FixMode;
  /** Creatures at the start. */
  n: number;
  /** `goal` and `shift`: the number of pairs to end with. */
  want: number;
}

/** What the child said and built. `saidPairs` is named after the fix (`tidy` and `shift`). */
export interface FixReply {
  total: number;
  saidLeft: boolean;
  saidPairs?: number;
}

export function judgeFix(task: FixTask, reply: FixReply): string {
  const odd = task.n % 2 === 1;
  if (reply.saidLeft !== odd) return odd ? "missed-left" : "saw-left";
  if (reply.total % 2 === 1) return "still-alone";
  if (task.mode !== "tidy" && reply.total !== task.want * 2) return "other-pairs";
  if (task.mode === "goal" || reply.saidPairs === reply.total / 2) return "right";
  return reply.saidPairs === reply.total ? "counted-all" : "pairs-off";
}

/** Tier 1 sizes, odd and even in turn. */
const TIDY = [3, 4, 5, 6] as const;
/** Tier 2 as [creatures, pairs to make]: add, leave, send home. */
const GOALS: readonly (readonly [number, number])[] = [[5, 3], [6, 3], [7, 3], [8, 4], [5, 2], [6, 3], [7, 4], [8, 4]];
/** Tier 3 as [creatures, extra pairs]: 1 more pair, or the same number. */
const SHIFTS: readonly (readonly [number, 0 | 1])[] = [[9, 1], [8, 0], [7, 0], [10, 0], [7, 1], [8, 0], [9, 0], [10, 0]];
const FACES = ["🦇", "🐭", "🦎", "🐸", "🐌"] as const;

export function fixPairs(rng: Rng, { tier }: Level): Ask {
  const mode: FixMode = byTier(tier, "tidy", "goal", "shift");
  // One draw folded onto the list, so neighbouring seeds give different rounds.
  const draw = ri(rng, 0, 999);
  let round: readonly [number, number, number];
  if (mode === "tidy") round = [TIDY[draw % TIDY.length]!, 0, 0];
  else if (mode === "goal") round = [...GOALS[draw % GOALS.length]!, 0];
  else {
    const [size, more] = SHIFTS[draw % SHIFTS.length]!;
    round = [size, Math.floor(size / 2) + more, more];
  }
  const [n, want, more] = round;
  // Tier 3 hides the half-empty box anywhere; elsewhere it comes last.
  const gap = mode === "shift" ? ri(rng, 0, Math.ceil(n / 2) - 1) : Math.ceil(n / 2) - 1;

  const slips = [
    n % 2 === 1 ? "missed-left" : "saw-left",
    "still-alone",
    ...(mode === "tidy" ? [] : ["other-pairs"]),
    ...(mode === "goal" ? [] : ["counted-all", "pairs-off"]),
  ];
  const words = Object.fromEntries(
    ["group", "creature", "partner", "stepLeft", "stepFix", "stepCount", "stepGoal", "stepMore", "stepSame", "yes", "no", "next", "add", "remove", "pairsName", "check"].map((k) => [k, `§fx.${k}`]),
  );
  const question: Ask = {
    game: "fixpairs",
    payload: { mode, n, want, more: more === 1, gap, face: pick(rng, FACES), words },
    correctId: "right",
    options: ["right", ...slips].map((id) => ({ id, label: `§fx.v.${id.replace(/-/g, "_")}` })),
    prompt: "fixpairs.left",
    vars: {},
    title: "nt.fixpairs",
  };
  return tagWrong(question, slips.map((s): [string, string] => [s, s]));
}
