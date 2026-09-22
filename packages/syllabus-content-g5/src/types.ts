import type { Competency } from "@learncoreskills/competency-model";
import type { MasterySignal } from "@learncoreskills/plugin-engine";

/**
 * Mirrors `subjects/mathematics/src/exerciseDefinitions.ts`'s pre-`normalizeSession` shape
 * structurally, without importing the root `@learncoreskills/subject-math` package (which itself
 * imports this content package — a workspace cycle). `createSession` here returns each template
 * factory's own raw session (e.g. `MultipleChoiceSession`) — the integration site in
 * `exerciseDefinitions.ts` wraps it through the existing `normalizeSession(pluginId, session)`
 * helper, exactly as every hand-built package's entry already does; this content package does not
 * duplicate that normalization.
 */
export interface RawSession {
  grade: number;
  questions: { id: string }[];
}

export interface ExerciseDefinitionSource {
  key: string;
  label: string;
  icon: string;
  pluginId: string;
  competency: Competency;
  competencies: Competency[];
  createSession: (grade: number, seed: number) => RawSession;
  createMasterySignal: (
    raw: never,
    correct: boolean,
    timeMs: number,
    timestamp: number,
    endReason?: "correct" | "wrong-answer" | "timeout",
  ) => MasterySignal;
}
