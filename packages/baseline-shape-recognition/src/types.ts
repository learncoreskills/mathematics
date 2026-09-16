import type { Question } from "@learncoreskills/plugin-engine";

export type Grade = 1;

export const COMPETENCY_ID = "math.geometry.baseline-shapes";

export type ShapeName = "circle" | "square" | "triangle" | "rectangle";

export interface QuestionOption {
  id: string;
  label: string;
}

/** Names circle, square, triangle, rectangle (spec FR-002). */
export interface ShapeRecognitionQuestion extends Question {
  grade: Grade;
  shape: ShapeName;
  emoji: string;
  options: QuestionOption[];
  correctOptionId: string;
}

export interface ShapeRecognitionSession {
  grade: Grade;
  questions: ShapeRecognitionQuestion[];
}
