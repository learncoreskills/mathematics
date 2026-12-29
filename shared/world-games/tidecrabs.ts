import { shuffle, type Rng } from "@learncoreskills/activity-kit";

import { byTier, ri, type Ask, type Level } from "./common.js";

// Tide Takes Crabs (K take-from stories within 10): crabs on the sand, some swim out with a wave, the child says how many
// are left. Tier 1 "send" (3-5 crabs): the child acts the story out, sending crabs to sea. Tier 2 "watch" (4-8): the
// child counts the crabs, the wave takes some and the rest dig in. Tier 3 "hidden" (6-10): the crabs are never seen at
// the start, only their number; the swimmers show. Answer: how many crabs stay.

export type TideMode = "send" | "watch" | "hidden";

export function tideCrabs(rng: Rng, l: Level): Ask {
  const tier = Math.min(3, Math.max(1, l.tier));
  const mode = byTier<TideMode>(tier, "send", "watch", "hidden");
  const lo = byTier(tier, 3, 4, 6);
  const hi = byTier(tier, 5, 8, 10);
  // The answer is drawn first, so that neighbouring seeds (the samples) differ in it. Tiers 2 and 3 also roll "none
  // left"; tier 1 never does, as sending every crab out needs no counting.
  const fewest = byTier(tier, 1, 0, 0);
  const most = byTier(tier, 4, 7, 8);
  const left = fewest + (ri(rng, 0, 99) % (most - fewest + 1));
  // Never half: then "count the swimmers" would give the right answer.
  const totals: number[] = [];
  for (let t = lo; t <= hi; t++) if (t - left >= (tier === 3 ? 2 : 1) && t !== left * 2) totals.push(t);
  const total = totals[ri(rng, 0, totals.length - 1)]!;
  const take = total - left;
  const gone = shuffle(rng, Array.from({ length: total }, (_, i) => i))
    .slice(0, take)
    .sort((a, b) => a - b);

  const max = byTier(tier, 5, 8, 10);
  const options: Ask["options"] = [];
  const misconception: Record<string, string> = {};
  for (let n = 0; n <= max; n++) {
    const id = String(n);
    options.push({ id, label: id });
    if (n === left) continue;
    misconception[id] =
      n === total ? "start" : n === take ? "gone" : Math.abs(n - left) === 1 ? "miscount" : n < left ? "few" : "many";
  }

  return {
    game: "tidecrabs",
    payload: {
      mode,
      total,
      take,
      gone,
      max,
      words: {
        sea: "§tc.sea",
        sand: "§tc.sand",
        crab: "§tc.crab",
        send: "§tc.send",
        back: "§tc.back",
        swimmer: "§tc.swimmer",
        wave: "§tc.wave",
        again: "§tc.again",
        dug: "§tc.dug",
        answer: "§tc.answer",
        take: "§tc.take",
        leaves: "§tc.leaves",
      },
    },
    correctId: String(left),
    options,
    prompt: `tidecrabs.${mode}`,
    vars: mode === "send" ? { a: total, b: take } : mode === "hidden" ? { a: total } : {},
    title: "op.tidecrabs",
    misconception,
  };
}
