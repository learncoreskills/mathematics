import type { Question } from "@learncoreskills/plugin-engine";

export type Grade = 1;

export const COMPETENCY_ID = "math.measurement.baseline-comparison";

export type Attribute = "length" | "weight" | "capacity";

export interface QuestionOption {
  id: string;
  label: string;
}

/** Compares two objects directly: longer/shorter, heavier/lighter, holds-more/less (spec FR-002). */
export interface DirectComparisonQuestion extends Question {
  grade: Grade;
  attribute: Attribute;
  prompt: string;
  options: [QuestionOption, QuestionOption];
  correctOptionId: string;
}

export interface DirectComparisonSession {
  grade: Grade;
  questions: DirectComparisonQuestion[];
}
