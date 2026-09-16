import type { Question } from "@learncoreskills/plugin-engine";

export type Grade = 1;

export const COUNTING_COMPETENCY_ID = "math.number-sense.baseline-counting";
export const SUBITIZING_COMPETENCY_ID = "math.number-sense.baseline-subitizing";
export const DIGIT_COMPETENCY_ID = "math.number-sense.baseline-digits";
export const COMPARE_GROUPS_COMPETENCY_ID = "math.comparing-ordering.baseline-groups";

export interface QuestionOption {
  id: string;
  label: string;
}

/** Counts objects to 20 (spec FR-002) — equation-style, numeric answer. */
export interface CountingQuestion extends Question {
  kind: "counting";
  grade: Grade;
  competencyId: typeof COUNTING_COMPETENCY_ID;
  count: number;
  emoji: string;
  correctAnswer: number;
}

/** Subitizes quantities to 5 (spec FR-002) — equation-style, numeric answer. */
export interface SubitizingQuestion extends Question {
  kind: "subitizing";
  grade: Grade;
  competencyId: typeof SUBITIZING_COMPETENCY_ID;
  count: number;
  emoji: string;
  correctAnswer: number;
}

/** Recognises written digits 0-9 (spec FR-002) — choice-style: pick the digit matching a shown quantity. */
export interface DigitQuestion extends Question {
  kind: "digit";
  grade: Grade;
  competencyId: typeof DIGIT_COMPETENCY_ID;
  count: number;
  emoji: string;
  options: QuestionOption[];
  correctOptionId: string;
}

/** Compares two groups by quantity (spec FR-002) — choice-style: pick which side has more. */
export interface CompareGroupsQuestion extends Question {
  kind: "compare-groups";
  grade: Grade;
  competencyId: typeof COMPARE_GROUPS_COMPETENCY_ID;
  leftCount: number;
  rightCount: number;
  leftEmoji: string;
  rightEmoji: string;
  options: QuestionOption[];
  correctOptionId: "left" | "right";
}

export type CountingQuantitiesQuestion =
  | CountingQuestion
  | SubitizingQuestion
  | DigitQuestion
  | CompareGroupsQuestion;

export interface CountingQuantitiesSession {
  grade: Grade;
  questions: CountingQuantitiesQuestion[];
}
