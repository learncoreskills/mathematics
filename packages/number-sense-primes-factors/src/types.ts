import type { Question } from "@learncoreskills/plugin-engine";

export type Grade = 1 | 2 | 3 | 4 | 5;

export const COMPETENCY_ID = "math.number-sense.primes-factors";

export interface QuestionOption {
  id: string;
  label: string;
}

export interface PrimesFactorsQuestion extends Question {
  grade: Grade;
  kind: "is-prime" | "is-factor" | "common-multiple";
  prompt: string;
  /** Present for "is-prime" and "is-factor". */
  options?: QuestionOption[];
  /** Present for "is-prime" and "is-factor". */
  correctOptionId?: string;
  /** Present for "common-multiple". */
  numericAnswer?: number;
  /**
   * Internal/testability only: the N checked for primality when kind is "is-prime". Not part of
   * the plugin contract's prescribed shape — exposed so tests can assert N is never 1 (contract
   * rule 7) without parsing the prompt string.
   */
  n?: number;
}

export interface PrimesFactorsSession {
  grade: Grade;
  questions: PrimesFactorsQuestion[];
}
