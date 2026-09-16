import type { MasterySignal, Plugin, QuestionPresentationResult } from "@learncoreskills/plugin-engine";

import { generateDirectComparisonQuestion } from "./generate.js";
import { createRng } from "./rng.js";
import {
  COMPETENCY_ID,
  type DirectComparisonQuestion,
  type DirectComparisonSession,
  type Grade,
} from "./types.js";

/** Pure. Sources grade/questionId from the given question. */
export function createMasterySignal(
  question: DirectComparisonQuestion,
  correct: boolean,
  timeMs: number,
  timestamp: number,
  endReason?: "correct" | "wrong-answer" | "timeout",
): MasterySignal {
  return {
    competencyId: COMPETENCY_ID,
    grade: question.grade,
    correct,
    timeMs,
    timestamp,
    questionId: question.id,
    ...(endReason && { endReason }),
  };
}

/**
 * Deterministic: same (grade, seed) always returns a deep-equal DirectComparisonSession with
 * exactly 10 questions, all at the given grade.
 */
export function createSession(grade: Grade, seed: number): DirectComparisonSession {
  const rng = createRng(seed);
  const questions: DirectComparisonQuestion[] = [];
  for (let i = 0; i < 10; i++) {
    const subSeed = Math.floor(rng() * 0xffffffff);
    questions.push(generateDirectComparisonQuestion(grade, subSeed));
  }
  return { grade, questions };
}

/** The Plugin implementation (contracts/baseline-plugin.contract.md) — trains math.measurement.baseline-comparison. */
export const baselineDirectComparisonPlugin: Plugin<DirectComparisonQuestion, string> = {
  id: "baseline-direct-comparison",
  competencyIds: [COMPETENCY_ID],
  generateQuestion(grade, seed) {
    return generateDirectComparisonQuestion(grade, seed);
  },
  validateAnswer(question, answer) {
    return { correct: answer === question.correctOptionId };
  },
  toPresentation(question): QuestionPresentationResult {
    return {
      presentation: { kind: "choice", prompt: question.prompt, options: question.options },
      correctAnswer: question.correctOptionId,
    };
  },
};
