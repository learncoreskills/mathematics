import type { Question } from "@learncoreskills/plugin-engine";

export type Grade = 1 | 2 | 3 | 4 | 5;

export interface MultiplyDivideTenQuestion extends Question {
  grade: Grade;
  operator: "×" | "÷";
  equation: string;
  correctAnswer: number;
}

export interface MultiplyDivideTenSession {
  grade: Grade;
  questions: MultiplyDivideTenQuestion[];
}
