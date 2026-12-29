import type { Rng } from "@learncoreskills/activity-kit";

import { pick, ri, type Ask, type Level } from "./common.js";
import { slipOf, type FlashSlip } from "./fireflyflash.js";

// Ten-Frame Rebuild (see it at a glance, Counting Creek): a picture shows for a moment, then the child builds that
// many pebbles in an empty ten-frame. Tier 1: copy a ten-frame of 1-5. Tier 2: turn a die face or fingers (1-5) into
// pebbles. Tier 3: 6-10 as "5 and some" (a full row and more, two dice or two hands). Any spaces count: only how many.

export interface TenFlashGroup {
  kind: "frame" | "die" | "hand";
  n: number;
  /** Frame: filled spaces (0-9, top row first). Die: lit cells (0-8) of a 3 by 3 grid. Hand: raised fingers (0-4). */
  cells: number[];
}

const FACES: number[][] = [[], [4], [2, 6], [2, 4, 6], [0, 2, 6, 8], [0, 2, 4, 6, 8]];
const first = (n: number): number[] => Array.from({ length: n }, (_, i) => i);
const group = (kind: TenFlashGroup["kind"], n: number): TenFlashGroup => ({ kind, n, cells: kind === "die" ? [...FACES[n]!] : first(n) });

export function tenFlash(rng: Rng, l: Level): Ask {
  const tier = Math.min(3, Math.max(1, l.tier));
  // Each tier reads its own stretch of the seeded stream, and nearby seeds can start alike.
  for (let skip = 0; skip < 29 + (tier - 1) * 211; skip++) ri(rng, 0, 1);
  const big = tier === 3;
  const n = big ? ri(rng, 6, 10) : ri(rng, 1, 5);

  let groups: TenFlashGroup[];
  if (tier === 1) groups = [group("frame", n)];
  else if (tier === 2) groups = [group(pick(rng, ["die", "hand"] as const), n)];
  else {
    const kind = pick(rng, ["frame", "die", "hand"] as const);
    if (kind === "frame") groups = [group("frame", n)];
    else {
      groups = [group(kind, 5), group(kind, n - 5)];
      // Either side may hold the five.
      if (ri(rng, 0, 1) === 1) groups.reverse();
    }
  }

  const correctId = String(n);
  const numbers = first(10).map((i) => i + 1);
  const misconception: Record<string, FlashSlip> = {};
  for (const said of numbers) if (said !== n) misconception[String(said)] = slipOf(said, n);

  return {
    game: "tenflash",
    payload: {
      groups,
      ms: [2000, 1700, 1800][tier - 1]!,
      // From 6 up, a whole row of five can be laid down as one thing.
      five: big,
      words: {
        look: "§tenflash.look",
        again: "§tenflash.again",
        shown: "§tenflash.shown",
        hidden: "§tenflash.hidden",
        frame: "§tenflash.frame",
        space: "§tenflash.space",
        row: "§tenflash.row",
        done: "§tenflash.done",
        and: "§tenflash.and",
      },
    },
    correctId,
    options: numbers.map((v) => ({ id: String(v), label: String(v) })),
    prompt: `tenflash.${["copy", "match", "some"][tier - 1]!}`,
    vars: {},
    title: "ns.tenflash",
    misconception,
  };
}
