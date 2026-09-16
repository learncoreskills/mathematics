import type { Question } from "@learncoreskills/plugin-engine";

export type Grade = 1 | 2 | 3 | 4 | 5;

export const COMPETENCY_ID = "math.number-sense.roman-numerals";

export type Direction = "read" | "write";

export interface QuestionOption {
  id: string;
  label: string;
}

/**
 * "read": prompt shows a Roman numeral, options are numbers (spec's "read" direction).
 * "write": prompt shows a number, options are Roman numerals (spec's "write" direction).
 */
export interface RomanNumeralsQuestion extends Question {
  grade: Grade;
  direction: Direction;
  prompt: string;
  options: QuestionOption[];
  correctOptionId: string;
}

export interface RomanNumeralsSession {
  grade: Grade;
  questions: RomanNumeralsQuestion[];
}
