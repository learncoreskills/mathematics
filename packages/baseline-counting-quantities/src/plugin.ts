import type { MasterySignal, Plugin, QuestionPresentationResult } from "@learncoreskills/plugin-engine";

import { generateCountingQuantitiesQuestion } from "./generate.js";
import { createRng } from "./rng.js";
import {
  COMPARE_GROUPS_COMPETENCY_ID,
  COUNTING_COMPETENCY_ID,
  DIGIT_COMPETENCY_ID,
  SUBITIZING_COMPETENCY_ID,
  type CountingQuantitiesQuestion,
  type CountingQuantitiesSession,
  type Grade,
} from "./types.js";

/**
 * Pure. Sources competencyId/grade/questionId from the given question — competencyId varies per
 * question `kind` (contract rule 5: one competency per generated question).
 */
export function createMasterySignal(
  question: CountingQuantitiesQuestion,
  correct: boolean,
  timeMs: number,
  timestamp: number,
  endReason?: "correct" | "wrong-answer" | "timeout",
): MasterySignal {
  return {
    competencyId: question.competencyId,
    grade: question.grade,
    correct,
    timeMs,
    timestamp,
    questionId: question.id,
    ...(endReason && { endReason }),
  };
}

/**
 * Deterministic: same (grade, seed) always returns a deep-equal CountingQuantitiesSession with
 * exactly 10 questions, all at the given grade.
 */
export function createSession(grade: Grade, seed: number): CountingQuantitiesSession {
  const rng = createRng(seed);
  const questions: CountingQuantitiesQuestion[] = [];
  for (let i = 0; i < 10; i++) {
    const subSeed = Math.floor(rng() * 0xffffffff);
    questions.push(generateCountingQuantitiesQuestion(grade, subSeed));
  }
  return { grade, questions };
}

/**
 * The Plugin implementation (contracts/baseline-plugin.contract.md) — trains the four
 * counting/number-sense baseline competencies.
 */
export const baselineCountingQuantitiesPlugin: Plugin<CountingQuantitiesQuestion, number | string> = {
  id: "baseline-counting-quantities",
  competencyIds: [
    COUNTING_COMPETENCY_ID,
    SUBITIZING_COMPETENCY_ID,
    DIGIT_COMPETENCY_ID,
    COMPARE_GROUPS_COMPETENCY_ID,
  ],
  generateQuestion(grade, seed) {
    return generateCountingQuantitiesQuestion(grade, seed);
  },
  validateAnswer(question, answer) {
    switch (question.kind) {
      case "counting":
      case "subitizing":
        return { correct: answer === question.correctAnswer };
      case "digit":
      case "compare-groups":
        return { correct: answer === question.correctOptionId };
    }
  },
  toPresentation(question): QuestionPresentationResult {
    if (question.kind === "counting" || question.kind === "subitizing") {
      return {
        presentation: { kind: "equation", equation: question.emoji.repeat(question.count) },
        correctAnswer: question.correctAnswer,
      };
    }
    if (question.kind === "digit") {
      return {
        presentation: {
          kind: "choice",
          prompt: `${question.emoji.repeat(question.count)} — which number is this?`,
          options: question.options,
        },
        correctAnswer: question.correctOptionId,
      };
    }
    return {
      presentation: {
        kind: "choice",
        prompt: `${question.leftEmoji.repeat(question.leftCount)}   vs   ${question.rightEmoji.repeat(question.rightCount)} — which side has more?`,
        options: question.options,
      },
      correctAnswer: question.correctOptionId,
    };
  },
};
