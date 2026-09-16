import type { Question } from "@learncoreskills/plugin-engine";

export type Grade = 1;

export const COMPETENCY_ID = "math.addition.baseline-concrete";

/** Adds/subtracts small quantities with objects visibly present (spec FR-002/FR-003). */
export interface ConcreteArithmeticQuestion extends Question {
  grade: Grade;
  operator: "+" | "-";
  leftCount: number;
  rightCount: number;
  emoji: string;
  correctAnswer: number;
}

export interface ConcreteArithmeticSession {
  grade: Grade;
  questions: ConcreteArithmeticQuestion[];
}
