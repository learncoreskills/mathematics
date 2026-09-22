import type { Question } from "@learncoreskills/plugin-engine";

/** 1..5, matching the owning Competency's own grade scale. A "P"-tier (baseline) competency uses
 *  grade 1, per the existing baseline-* packages' convention. */
export type Grade = 1 | 2 | 3 | 4 | 5;

export interface FillInBlankLocaleContent {
  /** Contains exactly one "___" marking the blank. */
  promptWithBlank: string;
  answer: string;
}

export interface FillInBlankContentEntry {
  grade: Grade;
  en: FillInBlankLocaleContent;
  fr: FillInBlankLocaleContent;
}

export interface FillInBlankTemplateConfig {
  /** Unique across the registry. */
  pluginId: string;
  /** The Competency.id this activity trains. */
  competencyId: string;
  /** >=1 entry per grade the competency spans. */
  bank: FillInBlankContentEntry[];
}

/** A generated fill-in-the-blank question. Carries both languages so the caller — not the plugin
 *  — decides which to present (031 contract invariant 5). */
export interface FillInBlankQuestion extends Question {
  grade: Grade;
  en: { promptWithBlank: string; answer: string };
  fr: { promptWithBlank: string; answer: string };
}

export interface FillInBlankSession {
  grade: Grade;
  questions: FillInBlankQuestion[];
}
