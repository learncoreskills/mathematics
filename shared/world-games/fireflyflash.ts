import { shuffle, type Rng } from "@learncoreskills/activity-kit";

import { pick, ri, type Ask, type Level } from "./common.js";

// Firefly Flash (subitizing, Counting Creek): a picture lights up for a moment and the child taps the number of the
// lily pad that says how many there were. Tier 1: 1-5 as die faces or fingers in counting order. Tier 2: 1-5 as
// scattered fireflies or any fingers, shown for less time. Tier 3: 6-10 as a full five on the left and some more, two
// dice or two hands. Tier 4: 6-10 with the five on either side, the two groups may be different pictures, shorter glance.

export type FlashKind = "fireflies" | "die" | "hand";
export type FlashSlip = "five" | "some" | "oneless" | "onemore" | "few" | "many";

export interface FlashGroup {
  kind: FlashKind;
  n: number;
  /** Fireflies and die: lit cells (0-8) of a 3 by 3 grid. Hand: raised fingers (0-4, the thumb is 4). */
  cells: number[];
}

const FACES: number[][] = [[], [4], [2, 6], [2, 4, 6], [0, 2, 6, 8], [0, 2, 4, 6, 8]];
const FINGERS = [0, 1, 2, 3, 4];

const some = (rng: Rng, from: number[], n: number): number[] => shuffle(rng, from).slice(0, n).sort((a, b) => a - b);

/** A group of 1-5. `loose`: fireflies lie anywhere and any fingers go up; a full five keeps its familiar shape. */
function group(rng: Rng, kind: FlashKind, n: number, loose: boolean): FlashGroup {
  if (kind === "hand") return { kind, n, cells: loose ? some(rng, FINGERS, n) : FINGERS.slice(0, n) };
  if (kind === "die" || !loose || n === 5) return { kind, n, cells: [...FACES[n]!] };
  return { kind, n, cells: some(rng, [0, 1, 2, 3, 4, 5, 6, 7, 8], n) };
}

export function slipOf(said: number, n: number): FlashSlip {
  if (n > 5 && said === 5) return "five";
  if (n > 5 && said === n - 5) return "some";
  if (said === n - 1) return "oneless";
  if (said === n + 1) return "onemore";
  return said < n ? "few" : "many";
}

export function fireflyFlash(rng: Rng, l: Level): Ask {
  const tier = Math.min(4, Math.max(1, l.tier));
  // Each tier reads its own stretch of the seeded stream, and nearby seeds can start alike.
  for (let skip = 0; skip < 11 + (tier - 1) * 173; skip++) ri(rng, 0, 1);
  const big = tier >= 3;
  const n = big ? ri(rng, 6, 10) : ri(rng, 1, 5);

  let groups: FlashGroup[];
  if (tier === 1) groups = [group(rng, pick(rng, ["die", "hand"] as const), n, false)];
  else if (tier === 2) groups = [group(rng, pick(rng, ["fireflies", "hand"] as const), n, true)];
  else if (tier === 3) {
    const kind = pick(rng, ["die", "hand"] as const);
    groups = [group(rng, kind, 5, false), group(rng, kind, n - 5, false)];
  } else {
    const kinds = ["fireflies", "die", "hand"] as const;
    groups = [group(rng, pick(rng, kinds), 5, true), group(rng, pick(rng, kinds), n - 5, true)];
    // Either side may hold the five.
    if (ri(rng, 0, 1) === 1) groups.reverse();
  }

  const correctId = String(n);
  const numbers = Array.from({ length: big ? 10 : 5 }, (_, i) => i + 1);
  const misconception: Record<string, FlashSlip> = {};
  for (const said of numbers) if (said !== n) misconception[String(said)] = slipOf(said, n);

  return {
    game: "fireflyflash",
    payload: {
      groups,
      ms: [1800, 1400, 2000, 1600][tier - 1]!,
      words: {
        look: "§flash.look",
        again: "§flash.again",
        shining: "§flash.shining",
        dark: "§flash.dark",
        pads: "§flash.pads",
      },
    },
    correctId,
    options: numbers.map((v) => ({ id: String(v), label: String(v) })),
    prompt: big ? "fireflyflash.some" : "fireflyflash.five",
    vars: {},
    title: "ns.fireflyflash",
    misconception,
  };
}
