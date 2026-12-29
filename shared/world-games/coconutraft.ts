import type { Rng } from "@learncoreskills/activity-kit";

import { byTier, ri, type Ask, type Level } from "./common.js";

// Two Islands, One Pile (K "put together" stories within 10): the child pushes two separate groups of coconuts onto one
// empty raft and taps how many there are altogether. Tier 1: totals 2-5, the two bunches stay apart on the raft. Tier 2: totals 6-8, everything
// lands in one heap. Tier 3: totals 7-10, the piles travel in baskets into a closed box and only the flags show each
// group, so the child has to join the two numbers. Answer: the number tapped.

export const RAFT_MAX = 10;
export type RaftStage = "bunches" | "heap" | "hold";

export function coconutRaft(rng: Rng, l: Level): Ask {
  // Halving the draw gives the first two seeds (the samples) different totals.
  const k = ri(rng, 0, 99);
  const lo = byTier(l.tier, 2, 6, 7);
  const total = lo + (Math.floor(k / 2) % (byTier(l.tier, 5, 8, 10) - lo + 1));
  const a = 1 + ((ri(rng, 0, 503) + l.tier) % (total - 1));
  const b = total - a;
  const stage: RaftStage = byTier(l.tier, "bunches", "heap", "hold");

  const options: Ask["options"] = [];
  const misconception: Record<string, string> = {};
  for (let n = 1; n <= RAFT_MAX; n++) {
    const id = String(n);
    options.push({ id, label: id });
    if (n === total) continue;
    misconception[id] =
      n === a || n === b ? "one-group" : Math.abs(n - total) === 1 ? "miscount" : n < total ? "few" : "many";
  }

  return {
    game: "coconutraft",
    payload: {
      islands: [a, b],
      stage,
      max: RAFT_MAX,
      words: {
        island1: "§rf.island1",
        island2: "§rf.island2",
        push1: `§rf.push1${stage === "hold" ? "Hold" : ""}`,
        push2: `§rf.push2${stage === "hold" ? "Hold" : ""}`,
        push: "§rf.push",
        raft: "§rf.raft",
        hold: "§rf.hold",
        flag: "§rf.flag",
        nut: "§rf.nut",
        nuts: "§rf.nuts",
        how: `§rf.how${stage === "hold" ? "Hold" : ""}`,
        count: "§rf.count",
        hear: "§rf.hear",
        lang: "§lang",
      },
    },
    correctId: String(total),
    options,
    prompt: stage === "hold" ? "raftPutHold" : "raftPut",
    vars: { a, b },
    title: "op.coconutraft",
    misconception,
  };
}
