import { randInt, shuffle, type Rng } from "@learncoreskills/activity-kit";

import type { Ask } from "./families.js";
import type { SignPiece } from "./signWrite.js";

type Point = [number, number];

/** `four`: four equal parts. `three`: three equal parts. `odd`: four parts of different sizes. */
export type PlateId = "four" | "three" | "odd";

export interface SlicePlate {
  id: PlateId;
  pieces: SignPiece[];
}

export interface SliceFixPayload {
  /** How the order is written: a fraction with words, words alone, or how much to leave empty. */
  ticket: "digits" | "words" | "leave";
  /** The number of quarters the ticket names. */
  k: number;
  plates: SlicePlate[];
  /** The plate on the counter at the start and the spaces that already hold a slice (never the order). */
  start: { plate: PlateId; on: number[] };
  /** Whether the child also names how much pizza is served. */
  naming: boolean;
}

type Outline = "circle" | "square";

const one = <T>(rng: Rng, items: readonly T[]): T => items[randInt(rng, 0, items.length - 1)]!;

const rect = (x0: number, y0: number, x1: number, y1: number): SignPiece => ({
  pts: [
    [x0, y0],
    [x1, y0],
    [x1, y1],
    [x0, y1],
  ],
});

/** Slices of the round pizza, or strips of the square one, with the given sizes in twelfths. */
function cut(rng: Rng, outline: Outline, twelfths: readonly number[]): SignPiece[] {
  const start = outline === "circle" ? randInt(rng, 0, 11) : 0;
  const flat = rng() < 0.5;
  let at = 0;
  return twelfths.map((size) => {
    const from = at;
    at += size;
    if (outline === "circle") return { arc: [(start + from) / 12, (start + at) / 12] };
    const [a, b] = [6 + (88 * from) / 12, 6 + (88 * at) / 12];
    return flat ? rect(6, a, 94, b) : rect(a, 6, b, 94);
  });
}

/** A square cut by a cross through (x, y): four rectangles, equal only when the cross is in the middle. */
const cross = (x: number, y: number): SignPiece[] => [rect(6, 6, x, y), rect(x, 6, 94, y), rect(x, y, 94, 94), rect(6, y, x, 94)];

/** A square cut from its corners to (x, y): four triangles, equal only when that point is the middle. */
function fan(x: number, y: number): SignPiece[] {
  const corners: Point[] = [
    [6, 6],
    [94, 6],
    [94, 94],
    [6, 94],
  ];
  return corners.map((c, i) => ({ pts: [c, corners[(i + 1) % 4]!, [x, y]] }));
}

const UNEVEN = [
  [6, 2, 2, 2],
  [5, 3, 2, 2],
];

/** A point away from the middle both ways, on either side. */
const off = (rng: Rng): Point => [one(rng, [30, 70]), one(rng, [34, 66])];

function plate(rng: Rng, outline: Outline, id: PlateId): SlicePlate {
  if (id === "three") return { id, pieces: cut(rng, outline, [4, 4, 4]) };
  // Equal and unequal plates share their cutting styles, so the style alone never tells which is which.
  const style = outline === "circle" ? "cut" : one(rng, ["cut", "cross", "fan"] as const);
  if (style === "cut") return { id, pieces: cut(rng, outline, id === "four" ? [3, 3, 3, 3] : shuffle(rng, one(rng, UNEVEN))) };
  const [x, y] = id === "four" ? [50, 50] : off(rng);
  return { id, pieces: style === "cross" ? cross(x, y) : fan(x, y) };
}

const SYMBOL: Record<PlateId, string> = { four: "◔", three: "△", odd: "≠" };

/**
 * Slice It Right: the plate holds the wrong amount of pizza and the child adds or takes off slices until it matches the
 * order. Tier 1: the plate is already cut in quarters; the order shows the fraction and its words. Tier 2: the order is
 * in words, and the child also picks the plate cut in quarters. Tier 3: the order says how much to leave empty, and the
 * child names the amount served.
 */
export function sliceFix(rng: Rng, tier: number): Ask {
  const level = Math.min(3, Math.max(1, tier));
  // Three quarters is the skill: it is the usual order, with an occasional contrast so it cannot be assumed. At tier 3,
  // k is the empty part, never two quarters (empty and served would match). This is the first draw, and seeds 1 and 2
  // draw about 0.6 and 0.7: the order of each list puts the usual case there.
  const k = one(rng, level === 3 ? [3, 1, 1, 1] : [1, 2, 3, 3, 3]);
  const target = level === 3 ? 4 - k : k;
  const outline: Outline = one(rng, ["circle", "square"]);
  const ids: PlateId[] = level === 1 ? ["four"] : shuffle(rng, ["four", "three", "odd"] as PlateId[]);
  const plates = ids.map((id) => plate(rng, outline, id));
  const shown = plates[randInt(rng, 0, plates.length - 1)]!;
  const spaces = shown.pieces.length;
  // On the right plate the child must sometimes add and sometimes take off.
  const count = shown.id !== "four" ? randInt(rng, 1, spaces) : rng() < 0.5 ? randInt(rng, 0, target - 1) : randInt(rng, target + 1, 4);
  const on = shuffle(
    rng,
    shown.pieces.map((_, i) => i),
  ).slice(0, count);

  const naming = level === 3;
  const correct = naming ? `four:${target}:${target}` : `four:${target}`;
  const misconception: Record<string, string> = {};
  const options: Ask["options"] = [];
  for (const p of plates) {
    for (let n = 0; n <= p.pieces.length; n++) {
      for (const name of naming ? [1, 2, 3] : [0]) {
        const id = naming ? `${p.id}:${n}:${name}` : `${p.id}:${n}`;
        options.push({ id, label: `${SYMBOL[p.id]} ${n}${naming ? ` · ${name}/4` : ""}` });
        if (id === correct) continue;
        misconception[id] =
          p.id === "three" ? "thirds"
          : p.id === "odd" ? "unequal"
          : n === target ? "name"
          : naming && n === k ? "leftOn"
          : n === 4 ? "whole"
          : !naming && n === 4 - target ? "gap"
          : n < target ? "few"
          : "many";
      }
    }
  }
  const payload: SliceFixPayload = { ticket: level === 1 ? "digits" : level === 2 ? "words" : "leave", k, plates, start: { plate: shown.id, on }, naming };
  return {
    game: "slice-fix",
    payload: { ...payload },
    correctId: correct,
    options,
    prompt: `sliceFix${level}`,
    vars: { $word: `ui.sfW${k}` },
    misconception,
  };
}
