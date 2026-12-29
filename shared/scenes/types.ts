import type { SceneBase } from "@learncoreskills/plugin-engine";

// Number scene data shapes. The app only knows the open `Scene` (SceneBase & { type: string });
// mathematics declares and registers its own scene types (079).

/** A number line from `min` to `max` (tick every `step`); `marked` values get hop arcs between
 *  them, `unknown` is drawn as "?". */
export interface NumberLineScene extends SceneBase {
  type: "number-line";
  min: number;
  max: number;
  step: number;
  marked: number[];
  unknown?: number;
  /** 079 F8: +1/-1 step mode - a button hops the marker one tick forward (`1`) or back (`-1`) from the last marked value; then the answer unlocks. */
  hop?: 1 | -1;
}

/**
 * 079 F3 *answering* scene: trace a numeral (`text`, "0".."20") by tapping its numbered checkpoints in
 * stroke order, starting at each stroke's start dot. Submits the checkpoint ids in tapped order
 * (`c1,c2,...`); a wrong tap submits at once, then a ghost replays the right order (see `numeralTraceMatches`).
 */
export interface NumeralTraceScene extends SceneBase {
  type: "numeral-trace";
  text: string;
}

/**
 * 079 F6 *answering* scene: a row of `glyphs` (one per object) leaving a START flag. `target` is the
 * 1-based place counted from START. `pick` submits a tapped place at once; `colour` lets the child tap
 * to colour one object and press Done. The answer is the place number as a string.
 */
export interface OrdinalQueueScene extends SceneBase {
  type: "ordinal-queue";
  glyphs: string[];
  direction: "ltr" | "rtl" | "ttb" | "btt";
  target: number;
  mode: "pick" | "colour";
  /** Show the ordinal badge (1st, 2nd...) under each object. */
  badges?: boolean;
  layoutSeed?: number;
}

/**
 * 079 F7 *answering* scene: two big numeral cards. `pick` taps the `ask`ed (bigger/smaller) card and
 * submits its id; `judge` offers Bigger / Smaller / Same picture buttons about the FIRST card
 * compared with the second (answer `bigger`, `smaller` or `same`); `twin` asks "same number?" (`same` / `different`).
 * After answering, `reveal` shows each card's quantity as dots, a ten-frame or a number line.
 */
export interface NumeralCompareScene extends SceneBase {
  type: "numeral-compare";
  mode: "pick" | "judge" | "twin";
  ask: "bigger" | "smaller";
  cards: { id: string; text: string; value: number; style?: 0 | 1 | 2 }[];
  reveal?: "dots" | "ten-frame" | "number-line";
}
