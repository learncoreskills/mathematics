import { type Rng } from "@learncoreskills/activity-kit";

import { byTier, ri, type Ask, type Level } from "./common.js";

// Turbo Dice Jump (count on within 20, Ten Turbo Bend): a road sign shows the bigger start number and a die shows the
// hops. The car waits at the sign; the child hops once for each dot on a road with no further numbers, says the numbers
// on the way, then taps where the car landed. Mostly counting on; about one round in five counts back.
// Tier 1: 2 or 3 hops inside the same ten, hop marks. Tier 2: 3 to 5 hops into another ten, hop marks. Tier 3: 4 to 6
// hops into another ten, no marks, and the die may be written first (3 + 9). Answer: `<on|back>:<hops>:<landing>`.

type Dir = "on" | "back";

/** The sign's number and the die's number for one round. */
function numbers(rng: Rng, tier: number, dir: Dir): { a: number; b: number } {
  const [aLo, aHi] = dir === "on" ? byTier<[number, number]>(tier, [5, 17], [6, 9], [7, 16]) : byTier<[number, number]>(tier, [5, 19], [11, 14], [11, 15]);
  const [bLo, bHi] = byTier<[number, number]>(tier, [2, 3], [3, 5], [4, 6]);
  for (;;) {
    const a = ri(rng, aLo, aHi);
    const b = ri(rng, bLo, bHi);
    const end = dir === "on" ? a + b : a - b;
    // Tier 1 stays inside one ten; the older tiers always cross into another.
    const crosses = Math.floor(a / 10) !== Math.floor(end / 10);
    if (b >= a || end > 20 || crosses === tier <= 1) continue;
    return { a, b };
  }
}

export function diceJump(rng: Rng, l: Level): Ask {
  const dir: Dir = rng() < 0.2 ? "back" : "on";
  const { a, b } = numbers(rng, l.tier, dir);
  const answer = dir === "on" ? a + b : a - b;
  // Only an addition can be written die first.
  const dieFirst = l.tier >= 3 && dir === "on" && rng() < 0.5;

  const id = (d: Dir, hops: number, land: number): string => `${d}:${hops}:${land}`;
  const endOf = (d: Dir, hops: number): number => (d === "on" ? a + hops : a - hops);
  const correctId = id(dir, b, answer);
  const misconception: Record<string, string> = {};
  const otherDir: Dir = dir === "on" ? "back" : "on";
  misconception[id(otherDir, b, endOf(otherDir, b))] = dir === "on" ? "wrong-way-on" : "wrong-way-back";
  for (const hops of [b - 1, b + 1]) {
    misconception[id(dir, hops, endOf(dir, hops))] = "jumps";
    misconception[id(dir, hops, answer)] = "jumps";
  }
  // Hopped right, then named another number.
  const step = dir === "on" ? 1 : -1;
  for (let land = 0; land <= 20; land++) {
    if (land === answer) continue;
    misconception[id(dir, b, land)] = land === answer - step ? "counted-start" : land === answer + step ? "one-too-far" : "lost-count";
  }

  const options = [correctId, ...Object.keys(misconception)].map((key) => {
    const [d, hops, land] = key.split(":");
    return { id: key, label: `${a} ${d === "on" ? "+" : "−"} ${hops} → ${land}` };
  });

  return {
    game: "dicejump",
    payload: {
      start: a,
      die: b,
      dieFirst,
      sign: dir === "on" ? "+" : "−",
      marks: l.tier <= 2,
      words: { sum: "§dice.sum", die: "§dice.die", plate: "§dice.plate", on: "§dice.on", back: "§dice.back", land: "§dice.land", road: "§dice.road", pad: "§dice.pad" },
    },
    correctId,
    options,
    prompt: dir === "on" ? "diceOn" : "diceBack",
    vars: { a, b },
    title: "fl.dicejump",
    misconception,
  };
}
