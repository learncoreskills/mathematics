import type { MasterySignal, Plugin, QuestionPresentationResult } from "@learncoreskills/plugin-engine";

import { generateAdditionQuestion } from "./generate.js";
import { createRng } from "./rng.js";
import type { AdditionQuestion, AdditionSession, Grade } from "./types.js";

const COMPETENCY_ID = "math.addition.mental";

/**
 * Pure. Produces exactly the shared MasterySignal shape from 004-exercise-plugin-engine,
 * sourcing competencyId/grade/questionId from the given question.
 */
export function createMasterySignal(
  question: AdditionQuestion,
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
 * Deterministic: same (grade, seed) always returns a deep-equal AdditionSession with exactly 10
 * questions, all at the given grade.
 */
export function createSession(grade: Grade, seed: number): AdditionSession {
  const rng = createRng(seed);
  const questions: AdditionQuestion[] = [];
  for (let i = 0; i < 10; i++) {
    const subSeed = Math.floor(rng() * 0xffffffff);
    questions.push(generateAdditionQuestion(grade, subSeed));
  }
  return { grade, questions };
}

/** The Plugin implementation (004's contract) — trains math.addition.mental. */
export const mentalAdditionPlugin: Plugin<AdditionQuestion, number> = {
  id: "mental-addition",
  competencyIds: [COMPETENCY_ID],
  generateQuestion(grade, seed) {
    return generateAdditionQuestion(grade, seed);
  },
  validateAnswer(question, answer) {
    return { correct: answer === question.correctSum };
  },
  toPresentation(question): QuestionPresentationResult {
    return {
      presentation: { kind: "equation", equation: `${question.operandA} + ${question.operandB}` },
      correctAnswer: question.correctSum,
    };
  },
};
