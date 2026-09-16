import type { Question } from "@learncoreskills/plugin-engine";

export type Grade = 1 | 2 | 3 | 4 | 5;

export interface MultiplicationQuestion extends Question {
  grade: Grade;
  factorA: number;
  factorB: number;
  correctProduct: number;
}

export interface MultiplicationSession {
  grade: Grade;
  questions: MultiplicationQuestion[];
}
