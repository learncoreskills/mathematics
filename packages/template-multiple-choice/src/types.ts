import type { Question } from "@learncoreskills/plugin-engine";

/** 1..5, matching the owning Competency's own grade scale. A "P"-tier (baseline) competency uses
 *  grade 1, per the existing baseline-* packages' convention. */
export type Grade = 1 | 2 | 3 | 4 | 5;

/** Bilingual content for one option list at one grade band (031 contract). */
export interface MultipleChoiceLocaleContent {
  prompt: string;
  options: string[];
  correctIndex: number;
}

export interface MultipleChoiceContentEntry {
  grade: Grade;
  en: MultipleChoiceLocaleContent;
  fr: MultipleChoiceLocaleContent;
}

export interface MultipleChoiceTemplateConfig {
  /** Unique across the registry. */
  pluginId: string;
  /** The Competency.id this activity trains. */
  competencyId: string;
  /** >=1 entry per grade the competency spans. */
  bank: MultipleChoiceContentEntry[];
}

export interface QuestionOption {
  id: string;
  label: string;
}

/** A generated multiple-choice question. Carries both languages so the caller — not the
 *  plugin — decides which to present (031 contract invariant 5). */
export interface MultipleChoiceQuestion extends Question {
  grade: Grade;
  en: { prompt: string; options: QuestionOption[] };
  fr: { prompt: string; options: QuestionOption[] };
  correctOptionId: string;
}

export interface MultipleChoiceSession {
  grade: Grade;
  questions: MultipleChoiceQuestion[];
}
