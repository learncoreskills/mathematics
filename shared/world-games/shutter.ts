import type { Rng } from "@learncoreskills/activity-kit";

import { opts, ri, tagWrong, type Ask, type Level } from "./common.js";

// Block shutter (K): a ten-frame is partly behind a shutter. The child knows how many blocks there are in all, sees
// some, and builds the hidden part block by block. Tiers 1 and 2 use a full frame (a small, then a big hidden part).
// Tier 3 holds 7 to 9 blocks with a big hidden part, so the pairs that make 10 no longer work; its empty spaces are
// crossed and stay outside the shutter.

/** [whole, hidden] for each tier. */
const SPLITS: [number, number][][] = [
  [[10, 1], [10, 2], [10, 3], [10, 4]],
  [[10, 5], [10, 6], [10, 7], [10, 8], [10, 9]],
  [[7, 5], [8, 5], [8, 6], [9, 5], [9, 6], [9, 7]],
];

export function blockShutter(rng: Rng, l: Level): Ask {
  const splits = SPLITS[Math.min(Math.max(l.tier, 1), 3) - 1]!;
  // 60 is a multiple of 4, 5 and 6, so every split is equally likely (and nearby seeds land on different ones).
  const [whole, hidden] = splits[ri(rng, 0, 59) % splits.length]!;
  const seen = whole - hidden;
  const options = opts(Array.from({ length: 11 }, (_, n) => String(n)));
  const ask: Ask = {
    game: "shutter",
    payload: {
      whole,
      seen,
      mirrored: ri(rng, 0, 1) === 1,
      words: { frame: "§shutter.frame", pile: "§shutter.pile", add: "§shutter.add", take: "§shutter.take", open: "§shutter.open", how: "§shutter.how", total: "§shutter.total", empty: "§shutter.empty" },
    },
    correctId: String(hidden),
    options,
    prompt: whole < 10 ? "blockShutterEmpty" : "blockShutter",
    vars: { whole, seen },
    title: "pv.shutter",
  };
  // Every wrong count names its slip: the part in view, the empty spaces counted as hiding, too few or too many.
  const slip = (n: number): string => (n === seen ? "seen" : whole < 10 && n === 10 - seen ? "covered" : n < hidden ? "few" : "many");
  return tagWrong(ask, options.map((o) => [o.id, slip(Number(o.id))]));
}
