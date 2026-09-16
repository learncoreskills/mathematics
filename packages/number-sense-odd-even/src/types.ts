import type { Question } from "@learncoreskills/plugin-engine";

export type Grade = 1 | 2 | 3 | 4 | 5;

export const COMPETENCY_ID = "math.number-sense.odd-even";

export type QuestionKind = "identify" | "odd-one-out";

export interface QuestionOption {
  id: string;
  label: string;
}

/**
 * Grades 1-4 (and half the time at grade 5): "identify" — is a single number odd or even.
 * Grade 5 (the other half of the time): "odd-one-out" — pick the number with a different parity
 * out of four.
 */
export interface OddEvenQuestion extends Question {
  grade: Grade;
  kind: QuestionKind;
  prompt: string;
  options: QuestionOption[];
  correctOptionId: string;
}

export interface OddEvenSession {
  grade: Grade;
  questions: OddEvenQuestion[];
}
