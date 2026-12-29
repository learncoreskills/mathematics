import { shuffle, type Rng } from "@learncoreskills/activity-kit";

import { byTier, pick, ri, type Ask, type Level } from "./common.js";

// Grab about ten: cars pour from a heap into a lane, the child stops the pour when it looks like "about N", then
// counts the grab to check the guess. The estimate comes first; counting only opens once the pour has stopped.

/** The lane holds this many parking cells (columns x rows); a pour never goes past SCOOP_MAX cars. */
export const SCOOP_COLS = 7;
export const SCOOP_ROWS = 5;
export const SCOOP_MAX = 30;
/** "About N" means N give or take this many. */
export const SCOOP_SLACK = 2;

export function scoop(rng: Rng, { tier }: Level): Ask {
  // Tier 1: about 10, with a row of ten to compare with. Tier 2: about 10, with only five to compare with.
  // Tier 3: about 10 or about 20, nothing to compare with, smaller or bigger cars and a quicker pour.
  const target = tier >= 3 ? pick(rng, [10, 20]) : 10;
  const sample = byTier(tier, 10, 5, 0);
  // Uneven clumps of one or two cars, so the amount cannot be worked out from how long the pour has run.
  const clumps = Array.from({ length: SCOOP_MAX }, () => ri(rng, 1, 2));
  const spots = shuffle(rng, Array.from({ length: SCOOP_COLS * SCOOP_ROWS }, (_, cell) => cell))
    .slice(0, SCOOP_MAX)
    .map((cell) => ({ cell, dx: ri(rng, -3, 3), dy: ri(rng, -3, 3) }));
  const options = [
    { id: "good", label: "§scoop.good" },
    { id: "few", label: "§scoop.few" },
    { id: "many", label: "§scoop.many" },
    { id: "judge", label: "§scoop.judge" },
  ];
  return {
    game: "scoop",
    payload: {
      target,
      low: target - SCOOP_SLACK,
      high: target + SCOOP_SLACK,
      sample,
      clumps,
      spots,
      tickMs: byTier(tier, 360, 320, 280),
      size: tier >= 3 ? pick(rng, [24, 30, 38]) : 32,
      words: {
        pour: "§scoop.pour",
        stop: "§scoop.stop",
        heap: "§scoop.heap",
        lane: "§scoop.lane",
        sample: "§scoop.sample",
        car: "§scoop.car",
        counted: "§scoop.counted",
        about: "§scoop.about",
        from: "§scoop.from",
        to: "§scoop.to",
        notEnough: "§scoop.notEnough",
        tooMany: "§scoop.tooMany",
        count: "§scoop.count",
        moreNext: "§scoop.moreNext",
        lessNext: "§scoop.lessNext",
        again: "§scoop.again",
        parked: "§scoop.parked",
      },
    },
    correctId: "good",
    options,
    prompt: "grabAbout",
    vars: { n: target },
    misconception: { few: "grab-few", many: "grab-many", judge: "grab-judge" },
  };
}
