import type { Rng } from "@learncoreskills/activity-kit";

import { byTier, pick, ri, type Ask, type Level } from "./common.js";

// Still the Same? (conservation of number, Counting Creek): the child looks at the ducks, then moves them into a ring, a
// bunch or spread out, and judges: still the same number, or different? No number is written anywhere. While they move,
// a duck may visibly walk out to the grass or swim in, and stays in view.
// Tier 1: 4-7 ducks; nothing, one out, or one in. Tier 2: 8-12, and one out with one new in (still the same number).
// Tier 3: 13-19, and several may go both ways, evenly (same) or unevenly (different).

type Change = readonly [out: number, came: number];

/** Half of each tier's rounds keep the number. */
const CHANGES: Change[][] = [
  [[0, 0], [0, 0], [1, 0], [0, 1]],
  [[0, 0], [1, 1], [1, 0], [0, 1]],
  [[0, 0], [0, 0], [1, 1], [2, 2], [1, 0], [0, 1], [2, 1], [1, 2]],
];

export function stillSame(rng: Rng, l: Level): Ask {
  const tier = Math.min(3, Math.max(1, l.tier));
  // Each tier reads its own stretch of the seeded stream, and nearby seeds can start alike.
  for (let skip = 0; skip < 31 + (tier - 1) * 223; skip++) ri(rng, 0, 1);
  const start = ri(rng, byTier(tier, 4, 8, 13), byTier(tier, 7, 12, 19));
  const [out, came] = pick(rng, CHANGES[tier - 1]!);
  const correctId = out === came ? "same" : "different";

  let slip = "uneven";
  if (out === came) slip = out === 0 ? "moved" : "trade";
  else if (came === 0) slip = "left";
  else if (out === 0) slip = "joined";
  const misconception: Record<string, string> = { [correctId === "same" ? "different" : "same"]: slip };

  return {
    game: "stillsame",
    payload: {
      start,
      out,
      came,
      words: {
        pond: "§stillsame.pond",
        grass: "§stillsame.grass",
        came: "§stillsame.came",
        shapes: "§stillsame.shapes",
        ring: "§stillsame.ring",
        bunch: "§stillsame.bunch",
        spread: "§stillsame.spread",
        verdict: "§stillsame.verdict",
        same: "§stillsame.same",
        different: "§stillsame.different",
      },
    },
    correctId,
    options: [
      { id: "same", label: "§stillsame.same" },
      { id: "different", label: "§stillsame.different" },
    ],
    prompt: "stillsame",
    vars: {},
    title: "ns.stillsame",
    misconception,
  };
}
