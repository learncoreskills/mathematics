import type { Question } from "@learncoreskills/plugin-engine";

export type Grade = 1 | 2 | 3 | 4 | 5;

export const COMPETENCY_ID = "math.place-value.rounding";

export interface QuestionOption {
  id: string;
  label: string;
}

/**
 * Grades 1-3: round an integer to the nearest 10 / 100 / 1,000. Grades 4-5: round a decimal to
 * 1 / 2 decimal places. Either way, exactly one of the 4 options is correct.
 */
export interface RoundingQuestion extends Question {
  grade: Grade;
  prompt: string;
  options: QuestionOption[];
  correctOptionId: string;
}

export interface RoundingSession {
  grade: Grade;
  questions: RoundingQuestion[];
}
