import type { MasterySignal, Plugin, QuestionPresentationResult } from "@learncoreskills/plugin-engine";

import { generateMultiplyDivideTenQuestion } from "./generate.js";
import { createRng } from "./rng.js";
import type { Grade, MultiplyDivideTenQuestion, MultiplyDivideTenSession } from "./types.js";

export const COMPETENCY_ID = "math.place-value.multiply-divide-ten";

/**
 * Pure. Produces exactly the shared MasterySignal shape from 004-exercise-plugin-engine,
 * sourcing competencyId/grade/questionId from the given question.
 */
export function createMasterySignal(
  question: MultiplyDivideTenQuestion,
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
 * Deterministic: same (grade, seed) always returns a deep-equal MultiplyDivideTenSession with
 * exactly 10 questions, all at the given grade.
 */
export function createSession(grade: Grade, seed: number): MultiplyDivideTenSession {
  const rng = createRng(seed);
  const questions: MultiplyDivideTenQuestion[] = [];
  for (let i = 0; i < 10; i++) {
    const subSeed = Math.floor(rng() * 0xffffffff);
    questions.push(generateMultiplyDivideTenQuestion(grade, subSeed));
  }
  return { grade, questions };
}

/** The Plugin implementation (004's contract) — trains math.place-value.multiply-divide-ten. */
export const placeValueMultiplyDivideTenPlugin: Plugin<MultiplyDivideTenQuestion, number> = {
  id: "place-value-multiply-divide-ten",
  competencyIds: [COMPETENCY_ID],
  generateQuestion(grade, seed) {
    return generateMultiplyDivideTenQuestion(grade, seed);
  },
  validateAnswer(question, answer) {
    return { correct: answer === question.correctAnswer };
  },
  toPresentation(question): QuestionPresentationResult {
    return {
      presentation: { kind: "equation", equation: question.equation },
      correctAnswer: question.correctAnswer,
    };
  },
};
