import type { Question } from "@learncoreskills/plugin-engine";

export type Grade = 1 | 2 | 3 | 4 | 5;

export interface DivisionQuestion extends Question {
  grade: Grade;
  dividend: number;
  divisor: number;
  correctQuotient: number;
}

export interface DivisionSession {
  grade: Grade;
  questions: DivisionQuestion[];
}
