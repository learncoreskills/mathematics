import type { Question } from "@learncoreskills/plugin-engine";

export type Grade = 1 | 2 | 3 | 4 | 5;

export interface SkipCountingQuestion extends Question {
  grade: Grade;
  step: number;
  sequence: [number, number, number];
  prompt: string;
  correctAnswer: number;
}

export interface SkipCountingSession {
  grade: Grade;
  questions: SkipCountingQuestion[];
}
