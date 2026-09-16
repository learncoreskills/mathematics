import type { Question } from "@learncoreskills/plugin-engine";

export type Grade = 1 | 2 | 3 | 4 | 5;

export interface SubtractionQuestion extends Question {
  grade: Grade;
  minuend: number;
  subtrahend: number;
  correctDifference: number;
}

export interface SubtractionSession {
  grade: Grade;
  questions: SubtractionQuestion[];
}
