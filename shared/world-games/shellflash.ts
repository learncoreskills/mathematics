import type { Rng } from "@learncoreskills/activity-kit";

import { byTier, ri, type Ask, type Level } from "./common.js";

// Flash and Fill (K join stories within 10): two groups of shells flash and hide, and the child fills a ten-frame with
// one counter for every shell. "add": shells sit in a bucket, then more wash in (one group after the other). "put": two
// rock pools show together. Tier 1: totals 2-5. Tier 2: totals 6-10, groups up to 5. Tier 3: the first group is shut
// away and only its number shows, so the child counts on from it. Answer: how many counters are in the frame.

export const FRAME = 10;
export type ShellStory = "add" | "put";

export interface ShellGroup {
  n: number;
  /** Lit cells (0-8) of a 3 by 3 grid, like a die face. Empty when the group is shut away. */
  cells: number[];
  /** Shut away: only the number on the lid shows. */
  lid: boolean;
}

const FACES: number[][] = [[], [4], [2, 6], [2, 4, 6], [0, 2, 6, 8], [0, 2, 4, 6, 8]];

export function shellFlash(rng: Rng, l: Level): Ask {
  const tier = Math.min(3, Math.max(1, l.tier));
  // One draw picks story and total, so that neighbouring seeds (the samples) differ in both.
  const k = ri(rng, 0, 99);
  const story: ShellStory = k % 2 === 0 ? "add" : "put";
  const lo = byTier(tier, 2, 6, 6);
  const total = lo + (Math.floor(k / 4) % (byTier(tier, 5, 10, 10) - lo + 1));
  let a: number;
  if (tier === 1) a = ri(rng, 1, total - 1);
  else if (tier === 2) a = ri(rng, Math.max(1, total - 5), Math.min(5, total - 1));
  else a = total - ri(rng, 1, Math.min(4, total - 5));
  const b = total - a;
  const lid = tier === 3;
  const groups: ShellGroup[] = [
    { n: a, cells: lid ? [] : [...FACES[a]!], lid },
    { n: b, cells: [...FACES[b]!], lid: false },
  ];

  const options: Ask["options"] = [];
  const misconception: Record<string, string> = {};
  for (let n = 1; n <= FRAME; n++) {
    const id = String(n);
    options.push({ id, label: id });
    if (n === total) continue;
    misconception[id] =
      n === a || n === b ? "one-group" : Math.abs(n - total) === 1 ? "miscount" : n < total ? "few" : "many";
  }

  return {
    game: "shellflash",
    payload: {
      story,
      groups,
      ms: byTier(tier, 1800, 2200, 2000),
      words: {
        first: `§sf.${story === "add" ? "bucket" : "pool1"}`,
        second: `§sf.${story === "add" ? "wave" : "pool2"}`,
        look: "§sf.look",
        again: "§sf.again",
        hidden: "§sf.hidden",
        shell: "§sf.shell",
        shells: "§sf.shells",
        frame: "§sf.frame",
        space: "§sf.space",
        done: "§sf.done",
        and: "§sf.and",
        make: "§sf.make",
      },
    },
    correctId: String(total),
    options,
    prompt: `shellflash.${story}${lid ? "Lid" : ""}`,
    vars: lid ? { a } : {},
    title: "op.shellflash",
    misconception,
  };
}
