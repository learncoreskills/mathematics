import type { Question } from "@learncoreskills/plugin-engine";

export type Grade = 1 | 2 | 3 | 4 | 5;

export const COMPETENCY_ID = "math.number-sense.ordinals";

export type OrdinalsQuestionKind = "number-to-word" | "word-to-number";

export interface QuestionOption {
  id: string;
  label: string;
}

/**
 * Asks either for the ordinal word of a given cardinal number ("number-to-word") or for the
 * cardinal number matching a given ordinal word ("word-to-number"). Exactly 4 options, one
 * correct (spec 020's data-model.md).
 */
export interface OrdinalsQuestion extends Question {
  grade: Grade;
  kind: OrdinalsQuestionKind;
  prompt: string;
  options: QuestionOption[];
  correctOptionId: string;
}

export interface OrdinalsSession {
  grade: Grade;
  questions: OrdinalsQuestion[];
}
