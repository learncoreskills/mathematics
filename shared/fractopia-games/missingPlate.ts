import { randInt, shuffle, type ActivityQuestion, type Rng } from "@learncoreskills/activity-kit";

import type { Ask } from "./families.js";

// The Missing Plate (K, half of a set): the number of snacks in all is told, one friend already has half, and the child
// gives the other friend the other half. Tier 1: up to 6 snacks, lined up in ten-frames. Tier 2: up to 10, heaped.
// Tier 3: up to 10, the first half is under a lid, so the child has to halve the number. The answer is the number of
// snacks put on the second plate.

export type PlateLook = "spots" | "heap" | "lid";

/** Places a snack can lie in a heap; more than a plate holds. */
export const PLATE_PLACES = 12;
/** The most snacks a plate holds: the same every time, so it gives nothing away. */
export const PLATE_MAX = 10;

export interface MissingPlatePayload {
  total: number;
  snack: string;
  look: PlateLook;
  /** Per plate, the order in which the heap places are filled. */
  places: [number[], number[]];
}

const SNACKS = ["🍪", "🍓", "🥨", "🍎", "🧁"];

const TIERS: { halves: number[]; look: PlateLook }[] = [
  { halves: [1, 2, 3], look: "spots" },
  { halves: [2, 3, 4, 5], look: "heap" },
  { halves: [2, 3, 4, 5], look: "lid" },
];

/** Keeps two rounds in a row from having the same number of snacks in all. */
export function noTotalTwiceRunning(): (question: ActivityQuestion) => string {
  let total = 0;
  let key = "";
  return (question) => {
    const next = (question["payload"] as MissingPlatePayload).total;
    if (next !== total) {
      total = next;
      key = question.id;
    }
    return key;
  };
}

export function missingPlate(rng: Rng, tier: number): Ask {
  const { halves, look } = TIERS[Math.min(3, Math.max(1, tier)) - 1]!;
  const all = Array.from({ length: PLATE_PLACES }, (_, i) => i);
  const places: [number[], number[]] = [shuffle(rng, all), shuffle(rng, all)];
  const snack = SNACKS[randInt(rng, 0, SNACKS.length - 1)]!;
  // Drawn after the shuffles: the first draws of neighbouring seeds are too alike to vary the total.
  const half = halves[randInt(rng, 0, halves.length - 1)]!;
  const total = half * 2;
  const payload: MissingPlatePayload = { total, snack, look, places };
  const correct = String(half);

  const options = Array.from({ length: PLATE_MAX + 1 }, (_, put) => String(put));
  const misconception: Record<string, string> = {};
  for (const id of options) {
    if (id !== correct) misconception[id] = Number(id) === total ? "all" : look === "lid" ? "lidHalf" : "uneven";
  }

  return {
    game: "missing-plate",
    payload: { ...payload },
    correctId: correct,
    options: options.map((id) => ({ id, label: id })),
    prompt: look === "lid" ? "plateLid" : "plate",
    vars: { total },
    misconception,
  };
}
