import type { Question } from "@learncoreskills/plugin-engine";

/** 1..5, matching the owning Competency's own grade scale. A "P"-tier (baseline) competency uses
 *  grade 1, per the existing baseline-* packages' convention. */
export type Grade = 1 | 2 | 3 | 4 | 5;

export interface NumericAnswerLocaleContent {
  prompt: string;
}

export interface NumericAnswerContentEntry {
  grade: Grade;
  en: NumericAnswerLocaleContent;
  fr: NumericAnswerLocaleContent;
  /** Language-independent. */
  correctValue: number;
}

export interface NumericAnswerTemplateConfig {
  /** Unique across the registry. */
  pluginId: string;
  /** The Competency.id this activity trains. */
  competencyId: string;
  /** >=1 entry per grade the competency spans. */
  bank: NumericAnswerContentEntry[];
}

/** A generated numeric-answer question. Carries both languages so the caller — not the plugin —
 *  decides which to present (031 contract invariant 5). */
export interface NumericAnswerQuestion extends Question {
  grade: Grade;
  en: { prompt: string };
  fr: { prompt: string };
  correctValue: number;
}

export interface NumericAnswerSession {
  grade: Grade;
  questions: NumericAnswerQuestion[];
}
