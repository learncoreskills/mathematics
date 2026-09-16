import type { MasterySignal, Plugin, QuestionPresentationResult } from "@learncoreskills/plugin-engine";

import { generatePositionalLanguageQuestion } from "./generate.js";
import { createRng } from "./rng.js";
import {
  COMPETENCY_ID,
  type Grade,
  type PositionalLanguageQuestion,
  type PositionalLanguageSession,
} from "./types.js";

/** Pure. Sources grade/questionId from the given question. */
export function createMasterySignal(
  question: PositionalLanguageQuestion,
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
 * Deterministic: same (grade, seed) always returns a deep-equal PositionalLanguageSession with
 * exactly 10 questions, all at the given grade.
 */
export function createSession(grade: Grade, seed: number): PositionalLanguageSession {
  const rng = createRng(seed);
  const questions: PositionalLanguageQuestion[] = [];
  for (let i = 0; i < 10; i++) {
    const subSeed = Math.floor(rng() * 0xffffffff);
    questions.push(generatePositionalLanguageQuestion(grade, subSeed));
  }
  return { grade, questions };
}

/** The Plugin implementation (contracts/baseline-plugin.contract.md) — trains math.geometry.baseline-position. */
export const baselinePositionalLanguagePlugin: Plugin<PositionalLanguageQuestion, string> = {
  id: "baseline-positional-language",
  competencyIds: [COMPETENCY_ID],
  generateQuestion(grade, seed) {
    return generatePositionalLanguageQuestion(grade, seed);
  },
  validateAnswer(question, answer) {
    return { correct: answer === question.correctOptionId };
  },
  toPresentation(question): QuestionPresentationResult {
    return {
      presentation: {
        kind: "choice",
        prompt: `${question.scene}\nWhere is ${question.subjectLabel}?`,
        options: question.options,
      },
      correctAnswer: question.correctOptionId,
    };
  },
};
