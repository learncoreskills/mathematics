import type { Question } from "@learncoreskills/plugin-engine";

export type Grade = 1 | 2 | 3 | 4 | 5;

export interface AdditionQuestion extends Question {
  grade: Grade;
  operandA: number;
  operandB: number;
  correctSum: number;
}

export interface AdditionSession {
  grade: Grade;
  questions: AdditionQuestion[];
}
