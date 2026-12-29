import { randInt, shuffle, type Rng } from "@learncoreskills/activity-kit";

import type { Ask } from "./families.js";

// Ring the Groups: animals on the shore. The child rings equal groups to show half, then smaller ones to show a quarter
// of the same set, and gives the number. Answer: `<half rings>-<half number>-<quarter rings>-<quarter number>`, where
// the rings are their sizes, largest first, joined with `.` (8 animals: `4.4-4-2.2.2.2-2`).

/** `count`: rings show how many they hold. `name`: the child counts them. `predict`: the number is said before ringing. */
export type RingMode = "count" | "name" | "predict";

export interface RingGroupsPayload {
  mode: RingMode;
  total: number;
  animal: string;
  /** The cell of a `columns`-wide grid each animal stands on. */
  spots: number[];
  columns: number;
  /** Number buttons run from 1 to this; above every half, so the row gives nothing away. */
  max: number;
}

export const RING_LEVELS: Record<1 | 2 | 3, { mode: RingMode; totals: number[] }> = {
  1: { mode: "count", totals: [4, 8] },
  2: { mode: "name", totals: [8, 12, 16] },
  3: { mode: "predict", totals: [12, 16, 20] },
};

const NUMBERS = 12;

const ANIMALS:{ emoji: string; key: string }[] = [
  { emoji: "🦀", key: "rg.crabs" },
  { emoji: "🐢", key: "rg.turtles" },
  { emoji: "🦆", key: "rg.ducks" },
  { emoji: "🐸", key: "rg.frogs" },
  { emoji: "🦭", key: "rg.seals" },
  { emoji: "🐙", key: "rg.octopuses" },
];

export const ringAnswer = (halfRings: number[], half: number, quarterRings: number[], quarter: number): string => {
  const sizes = (rings: number[]): string => [...rings].sort((a, b) => b - a).join(".");
  return `${sizes(halfRings)}-${half}-${sizes(quarterRings)}-${quarter}`;
};

const times = (count: number, size: number): number[] => Array.from({ length: count }, () => size);

export function ringGroups(rng: Rng, tier: number): Ask {
  const { mode, totals } = RING_LEVELS[Math.min(3, Math.max(1, tier)) as 1 | 2 | 3];
  const total = totals[randInt(rng, 0, totals.length - 1)]!;
  const animal = ANIMALS[randInt(rng, 0, ANIMALS.length - 1)]!;
  // Tier 1 stands in tidy rows of four; later the animals are scattered over a bigger patch of sand.
  const columns = mode === "count" ? 4 : 6;
  const cells = Array.from({ length: mode === "count" ? total : total <= 12 ? 24 : 30 }, (_, i) => i);
  const spots = mode === "count" ? cells : shuffle(rng, cells).slice(0, total).sort((a, b) => a - b);

  const h = total / 2;
  const q = total / 4;
  const halves = [h, h];
  const quarters = times(4, q);
  const correctId = ringAnswer(halves, h, quarters, q);

  // One slip at a time: each tagged answer differs from the right one in a single ring picture or number.
  const misconception: Record<string, string> = {};
  const tag = (id: string, name: string): void => {
    if (id !== correctId && misconception[id] === undefined) misconception[id] = name;
  };
  const halfRings = (rings: number[], name: string): void => tag(ringAnswer(rings, h, quarters, q), name);
  const quarterRings = (rings: number[], name: string): void => tag(ringAnswer(halves, h, rings, q), name);
  const halfSaid = (n: number, name: string): void => {
    if (n >= 1 && n <= NUMBERS && n !== h) tag(ringAnswer(halves, n, quarters, q), name);
  };
  const quarterSaid = (n: number, name: string): void => {
    if (n >= 1 && n <= NUMBERS && n !== q) tag(ringAnswer(halves, h, quarters, n), name);
  };

  halfRings(quarters, "fourForHalf");
  if (h > 2) halfRings(times(h, 2), "ringsOfTwo");
  halfRings([h + 1, h - 1], "unequal");
  halfRings([h, h - 1], "leftOut");
  halfSaid(total, "allOfThem");
  halfSaid(2, "countedRings");
  halfSaid(h - 1, "miscount");
  halfSaid(h + 1, "miscount");

  quarterRings(halves, "twoForQuarter");
  if (total % 4 === 0 && total / 4 !== 4 && total > 4) quarterRings(times(total / 4, 4), "ringsOfFour");
  if (q > 1) {
    quarterRings([q + 1, q, q, q - 1], "unequal");
    quarterRings([q, q, q, q - 1], "leftOut");
  } else {
    quarterRings([2, 1, 1], "unequal");
    quarterRings([1, 1, 1], "leftOut");
  }
  quarterSaid(h, "saidHalf");
  quarterSaid(total, "allOfThem");
  quarterSaid(4, "countedRings");
  quarterSaid(q - 1, "miscount");
  quarterSaid(q + 1, "miscount");

  const options = [correctId, ...Object.keys(misconception)].map((id) => ({ id, label: id }));
  const payload: RingGroupsPayload = { mode, total, animal: animal.emoji, spots, columns, max: NUMBERS };
  return {
    game: "ring-groups",
    payload: { ...payload },
    correctId,
    options,
    prompt: "ringGroups",
    vars: { total, $animals: animal.key },
    misconception,
  };
}
