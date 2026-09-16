import type { Question } from "@learncoreskills/plugin-engine";

export type Grade = 1 | 2 | 3 | 4 | 5;

export interface QuestionOption {
  id: string;
  label: string;
}

/**
 * A single generated question for math.number-sense.squares. `kind` "recognize" (grades 1-3)
 * asks whether a given number is a perfect square; `kind` "recall" (grades 4-5) asks for n
 * squared.
 */
export interface SquaresQuestion extends Question {
  grade: Grade;
  kind: "recognize" | "recall";
  prompt: string;
  /** Present for "recognize". Fixed order: [yes, no]. */
  options?: QuestionOption[];
  /** Present for "recognize". */
  correctOptionId?: string;
  /** Present for "recall". */
  numericAnswer?: number;
}

export interface SquaresSession {
  grade: Grade;
  questions: SquaresQuestion[];
}
