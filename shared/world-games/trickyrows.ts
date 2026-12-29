import type { Rng } from "@learncoreskills/activity-kit";

import { byTier, pick, ri, type Ask, type Level } from "./common.js";

// Tricky Rows (conservation of number, Counting Creek): Otter and Beaver each lay out a row. One row is stretched
// out and the other squeezed tight, so length says nothing. The child looks or counts, then says who has more,
// or that both have the same. Nothing marks the things off and no number is written anywhere.
// Tier 1: 3-8 things, rows start together, 2 or 3 apart. Tier 2: 6-12, 1 or 2 apart, the short row may sit anywhere.
// Tier 3: 11-20 on two lines, 1 or 2 apart. A third of the rounds are equal at every tier.

const THINGS = [
  ["strawberry", "🍓"],
  ["shell", "🐚"],
  ["mushroom", "🍄"],
  ["apple", "🍎"],
] as const;

/** Places along a row are percentages of its width. */
const EDGE = 4;
const FULL = 100 - 2 * EDGE;

export function trickyRows(rng: Rng, l: Level): Ask {
  const tier = Math.min(3, Math.max(1, l.tier));
  // The first draw deals the answer (its third) and the trap (where it falls inside that third). Each tier turns the
  // thirds by one place, so the same seed does not give the same answer at every tier.
  const draw = rng() * 3;
  const correctId = (["top", "bottom", "same"] as const)[(Math.floor(draw) + tier + 1) % 3]!;
  // Two times in three, in an unequal round, the shorter row is the one with more.
  const shorterHasMore = draw % 1 < 2 / 3;
  // Each tier then reads its own stretch of the seeded stream for the rows.
  for (let skip = 0; skip < 37 + (tier - 1) * 211; skip++) ri(rng, 0, 1);

  const lo = byTier(tier, 3, 6, 11);
  const hi = byTier(tier, 8, 12, 20);
  /** The closest two things of a squeezed row may sit, and how big each thing is drawn. */
  const tight = byTier(tier, 8, 7, 8.5);
  const size = byTier(tier, 7, 5.8, 7);
  /** Tier 3 has up to 20 things, so each collection wraps onto two lines and every thing stays big and apart. */
  const lines = tier === 3 ? 2 : 1;

  let top: number;
  let bottom: number;
  let longRow: "top" | "bottom";
  if (correctId === "same") {
    top = bottom = ri(rng, lo, hi);
    longRow = pick(rng, ["top", "bottom"] as const);
  } else {
    const gap = byTier(tier, ri(rng, 2, 3), ri(rng, 1, 2), ri(rng, 1, 2));
    const more = ri(rng, lo + gap, hi);
    [top, bottom] = correctId === "top" ? [more, more - gap] : [more - gap, more];
    const other = correctId === "top" ? "bottom" : "top";
    longRow = shorterHasMore ? other : correctId;
  }

  /** Each thing as [x, line]. A stretched line spans the whole width; squeezed lines start together. */
  const place = (row: "top" | "bottom", n: number): [number, number][] => {
    const first = Math.ceil(n / lines);
    const room = FULL - (first - 1) * tight;
    const start = EDGE + (row === longRow || tier === 1 ? 0 : (room * ri(rng, 0, 2)) / 2);
    return Array.from({ length: n }, (_, i) => {
      const line = i < first ? 0 : 1;
      const onLine = line === 0 ? first : n - first;
      const step = row === longRow ? FULL / (onLine - 1) : tight;
      return [Math.round((start + (i - line * first) * step) * 100) / 100, line];
    });
  };

  const misconception: Record<string, string> = {};
  for (const id of ["top", "bottom", "same"] as const) {
    if (id === correctId) continue;
    if (id === "same") misconception[id] = "leftover";
    else misconception[id] = id === longRow ? "longer" : "crowded";
  }

  const [thing, emoji] = pick(rng, THINGS);
  return {
    game: "trickyrows",
    payload: {
      emoji,
      size,
      top: place("top", top),
      bottom: place("bottom", bottom),
      words: {
        otter: "§trickyrows.otter",
        beaver: "§trickyrows.beaver",
        same: "§trickyrows.same",
        otterRow: "§trickyrows.otterRow",
        beaverRow: "§trickyrows.beaverRow",
        thing: `§trickyrows.one.${thing}`,
        matched: "§trickyrows.matched",
      },
    },
    correctId,
    options: [
      { id: "top", label: "§trickyrows.otter" },
      { id: "bottom", label: "§trickyrows.beaver" },
      { id: "same", label: "§trickyrows.same" },
    ],
    prompt: "trickyrows",
    vars: { $thing: `trickyrows.${thing}` },
    title: "ns.trickyrows",
    misconception,
  };
}
