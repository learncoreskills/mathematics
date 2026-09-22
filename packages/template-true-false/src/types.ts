import type { Question } from "@learncoreskills/plugin-engine";

/** 1..5, matching the owning Competency's own grade scale. A "P"-tier (baseline) competency uses
 *  grade 1, per the existing baseline-* packages' convention. */
export type Grade = 1 | 2 | 3 | 4 | 5;

export interface TrueFalseLocaleContent {
  statement: string;
  isTrue: boolean;
}

export interface TrueFalseContentEntry {
  grade: Grade;
  en: TrueFalseLocaleContent;
  fr: TrueFalseLocaleContent;
}

export interface TrueFalseTemplateConfig {
  /** Unique across the registry. */
  pluginId: string;
  /** The Competency.id this activity trains. */
  competencyId: string;
  /** >=1 entry per grade the competency spans. */
  bank: TrueFalseContentEntry[];
}

/** A generated true/false question. Carries both languages so the caller — not the plugin —
 *  decides which to present (031 contract invariant 5). */
export interface TrueFalseQuestion extends Question {
  grade: Grade;
  en: { statement: string };
  fr: { statement: string };
  isTrue: boolean;
}

export interface TrueFalseSession {
  grade: Grade;
  questions: TrueFalseQuestion[];
}
