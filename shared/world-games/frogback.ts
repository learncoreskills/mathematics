import { shuffle, type Rng } from "@learncoreskills/activity-kit";

import { pick, ri, type Ask, type Level } from "./common.js";

// Frog Hops Back (counting backward, Counting Creek): a frog sits on a numbered lily pad and the child taps the pads in
// backward order. The pads float in no order, and some carry bigger numbers, so "tap the biggest" does not work.
// Tier 1: start 3 to 6, down to 0, dots under each number.
// Tier 2: start 7 to 10, down to 0, numbers only.
// Tier 3: start 11 to 20, stop at the flag number (often across ten); there are pads past the flag too.

function rollEnds(rng: Rng, tier: number): { start: number; stop: number } {
  if (tier <= 1) return { start: ri(rng, 3, 6), stop: 0 };
  if (tier === 2) return { start: ri(rng, 7, 10), stop: 0 };
  const start = pick(rng, [ri(rng, 11, 14), ri(rng, 11, 14), ri(rng, 15, 20)]);
  return { start, stop: start - ri(rng, 4, 6) };
}

const span = (from: number, to: number): number[] => Array.from({ length: from - to + 1 }, (_, i) => from - i);

export function frogBack(rng: Rng, l: Level): Ask {
  const { start, stop } = rollEnds(rng, l.tier);
  const path = span(start - 1, stop);
  const extra = [start + 1, start + 2, ...(stop > 0 ? [stop - 1, stop - 2] : [])];
  const pads = shuffle(rng, [start, ...path, ...extra]);

  // The game sends the hops up to the first one that is not "1 less", so these are all the answers it can give.
  const correctId = path.join(">");
  const options: Ask["options"] = [{ id: correctId, label: path.join(" → ") }];
  const misconception: Record<string, string> = {};
  const add = (hops: number[], tag: string): void => {
    const id = hops.join(">");
    options.push({ id, label: hops.join(" → ") });
    misconception[id] = tag;
  };
  for (let i = 0; i <= path.length; i++) {
    const done = path.slice(0, i);
    if (i > 0 && i < path.length) add(done, "short");
    const at = i === 0 ? start : path[i - 1]!;
    for (const bad of pads) {
      if (bad === start || bad === path[i] || done.includes(bad)) continue;
      add([...done, bad], i === path.length ? "past" : bad > at ? "forward" : "skip");
    }
  }

  return {
    game: "frogback",
    payload: {
      start,
      stop,
      pads,
      dots: l.tier <= 1,
      words: { pond: "§frog.pond", pad: "§frog.pad", hop: "§frog.hop" },
    },
    correctId,
    options,
    prompt: stop === 0 ? "frogback.zero" : "frogback.flag",
    vars: { n: start, m: stop },
    misconception,
  };
}
