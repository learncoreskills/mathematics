import type { Question } from "@learncoreskills/plugin-engine";

export type Grade = 1 | 2 | 3 | 4 | 5;

export interface PowersOfTenQuestion extends Question {
  grade: Grade;
  operand: number;
  magnitude: number;
  operator: "+" | "-";
  equation: string;
  correctAnswer: number;
}

export interface PowersOfTenSession {
  grade: Grade;
  questions: PowersOfTenQuestion[];
}
