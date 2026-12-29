import type { SceneBase } from "@learncoreskills/plugin-engine";

// Fractopia boards (the Fractions world): shared scene data shapes. Registered in ../../registerScenes.ts.

/**
 * Pizza slicer. A whole (a pizza or a chocolate bar) cut into `parts` equal slices, or at the
 * unequal `cuts` of a "fair cut or not" picture.
 *  - `show`: display only; `shaded` slice indexes are coloured (the question's options answer it).
 *  - `shade`: *answering* — tap slices to colour them, press Done; submits how many are coloured.
 *  - `cut`: *answering* — step the number of equal cuts with − / +, press Done; submits the number of parts.
 * `wholes` > 1 draws several identical wholes in a row (improper fractions, mixed numbers); a shaded
 * index counts across wholes (`w * parts + i`).
 */
export interface FractionSliceScene extends SceneBase {
  type: "fraction-slice";
  shape: "pizza" | "bar";
  mode: "show" | "shade" | "cut";
  parts: number;
  wholes?: number;
  shaded?: number[];
  /** Ascending boundaries strictly between 0 and 1: draws unequal slices instead of `parts` equal ones. */
  cuts?: number[];
  emoji?: string;
}

/**
 * Fraction wall: one bar per denominator in `rows`, each split into that many equal bricks.
 *  - `show`: display only; `groupA` / `groupB` are brick ids (`"d:i"`) coloured in two tones.
 *  - `match`: *answering* — `source` (`n/d`) is shaded in its row; tap a brick of row `answerRow` to fill
 *    that row up to it, press Done; submits how many bricks are filled.
 *  - `compare`: *answering* — two fractions drawn as aligned bars; tap the one that is `ask`ed
 *    (`bigger` / `smaller`); submits `a` or `b`.
 */
export interface FractionWallScene extends SceneBase {
  type: "fraction-wall";
  mode: "show" | "match" | "compare";
  rows: number[];
  groupA?: string[];
  groupB?: string[];
  source?: { n: number; d: number };
  answerRow?: number;
  compare?: [{ n: number; d: number }, { n: number; d: number }];
  ask?: "bigger" | "smaller";
}

/**
 * Fraction ruler: a line from 0 to `max` with a tick every 1/`den`.
 *  - `show`: display only; the character stands on tick `marker`.
 *  - `place`: *answering* — tap a tick to hop there, press Done; submits the tick index (0..max*den).
 * `labels` chooses which ticks carry a number (ends of each whole, every tick, or none).
 */
export interface FractionRulerScene extends SceneBase {
  type: "fraction-ruler";
  mode: "show" | "place";
  max: number;
  den: number;
  marker?: number;
  labels?: "wholes" | "all" | "none";
  emoji?: string;
}
