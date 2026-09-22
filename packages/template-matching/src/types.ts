import type { Question } from "@learncoreskills/plugin-engine";

/** 1..5, matching the owning Competency's own grade scale. A "P"-tier (baseline) competency uses
 *  grade 1, per the existing baseline-* packages' convention. */
export type Grade = 1 | 2 | 3 | 4 | 5;

export interface MatchingPair {
  left: string;
  right: string;
}

export interface MatchingLocaleContent {
  /** >=2 pairs. */
  pairs: MatchingPair[];
}

export interface MatchingContentEntry {
  grade: Grade;
  en: MatchingLocaleContent;
  fr: MatchingLocaleContent;
}

export interface MatchingTemplateConfig {
  /** Unique across the registry. */
  pluginId: string;
  /** The Competency.id this activity trains. */
  competencyId: string;
  /** >=1 entry per grade the competency spans. */
  bank: MatchingContentEntry[];
}

export interface MatchingPairOption {
  id: string;
  label: string;
}

/** One left/right pair, resolved to ids so an answer can reference them stably regardless of
 *  shuffled right-side order. */
export interface MatchingQuestionPair {
  left: MatchingPairOption;
  /** The right-side options for this pair's left item to be matched against, in shuffled order. */
  rightOptions: MatchingPairOption[];
  correctRightId: string;
}

/** A generated matching question. Carries both languages so the caller — not the plugin — decides
 *  which to present (031 contract invariant 5). */
export interface MatchingQuestion extends Question {
  grade: Grade;
  en: { pairs: MatchingQuestionPair[] };
  fr: { pairs: MatchingQuestionPair[] };
}

export interface MatchingSession {
  grade: Grade;
  questions: MatchingQuestion[];
}

/** answer[leftId] = the rightId the learner matched it to. */
export type MatchingAnswer = Record<string, string>;
