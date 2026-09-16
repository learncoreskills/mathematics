import type { Question } from "@learncoreskills/plugin-engine";

export type Grade = 1;

export const COMPETENCY_ID = "math.geometry.baseline-position";

export type Position = "on" | "under" | "behind" | "between" | "next-to";

export interface QuestionOption {
  id: string;
  label: string;
}

/** Uses positional language: on/under/behind/between/next to (spec FR-002). */
export interface PositionalLanguageQuestion extends Question {
  grade: Grade;
  position: Position;
  subjectLabel: string;
  /** A simple, deterministic text "scene" depicting the relationship (research.md: emoji/text glyphs, no asset pipeline). */
  scene: string;
  options: QuestionOption[];
  correctOptionId: string;
}

export interface PositionalLanguageSession {
  grade: Grade;
  questions: PositionalLanguageQuestion[];
}
