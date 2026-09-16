import type { Question } from "@learncoreskills/plugin-engine";

export type Grade = 1 | 2 | 3 | 4 | 5;

export const COMPETENCY_ID = "math.number-sense.negative-numbers";

export interface QuestionOption {
  id: string;
  label: string;
}

/**
 * Two question kinds (spec's data-model.md):
 *  - "position": a number-line "what comes next/before" question, negatives allowed. Numeric
 *    answer via `numericAnswer`.
 *  - "compare": a real-world colder/owes-more comparison, presented as a 2-option choice via
 *    `options`/`correctOptionId`.
 */
export interface NegativeNumbersQuestion extends Question {
  grade: Grade;
  kind: "position" | "compare";
  prompt: string;
  numericAnswer?: number;
  options?: QuestionOption[];
  correctOptionId?: string;
}

export interface NegativeNumbersSession {
  grade: Grade;
  questions: NegativeNumbersQuestion[];
}
