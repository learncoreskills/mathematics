import type { Question } from "@learncoreskills/plugin-engine";

export type Grade = 1 | 2 | 3 | 4;

export const COMPETENCY_ID = "math.number-sense.counting-range";

export interface QuestionOption {
  id: string;
  label: string;
}

export interface CountingRangeQuestion extends Question {
  grade: Grade;
  kind: "next" | "previous" | "compare";
  prompt: string;
  /** Present when kind is "next" or "previous". */
  numericAnswer?: number;
  /** Present when kind is "compare" — exactly 2 entries. */
  options?: QuestionOption[];
  /** Present when kind is "compare". */
  correctOptionId?: string;
}

export interface CountingRangeSession {
  grade: Grade;
  questions: CountingRangeQuestion[];
}
