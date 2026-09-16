import type { MasterySignal, Plugin, QuestionPresentationResult } from "@learncoreskills/plugin-engine";

import { generateMultiplicationQuestion } from "./generate.js";
import { createRng } from "./rng.js";
import type { MultiplicationQuestion, MultiplicationSession, Grade } from "./types.js";

const COMPETENCY_ID = "math.multiplication.mental";

/**
 * Pure. Produces exactly the shared MasterySignal shape from 004-exercise-plugin-engine,
 * sourcing competencyId/grade/questionId from the given question.
 */
export function createMasterySignal(
  question: MultiplicationQuestion,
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
 * Deterministic: same (grade, seed) always returns a deep-equal MultiplicationSession with exactly
 * 10 questions, all at the given grade.
 */
export function createSession(grade: Grade, seed: number): MultiplicationSession {
  const rng = createRng(seed);
  const questions: MultiplicationQuestion[] = [];
  for (let i = 0; i < 10; i++) {
    const subSeed = Math.floor(rng() * 0xffffffff);
    questions.push(generateMultiplicationQuestion(grade, subSeed));
  }
  return { grade, questions };
}

/** The Plugin implementation (004's contract) — trains math.multiplication.mental. */
export const mentalMultiplicationPlugin: Plugin<MultiplicationQuestion, number> = {
  id: "mental-multiplication",
  competencyIds: [COMPETENCY_ID],
  generateQuestion(grade, seed) {
    return generateMultiplicationQuestion(grade, seed);
  },
  validateAnswer(question, answer) {
    return { correct: answer === question.correctProduct };
  },
  toPresentation(question): QuestionPresentationResult {
    return {
      presentation: { kind: "equation", equation: `${question.factorA} × ${question.factorB}` },
      correctAnswer: question.correctProduct,
    };
  },
};
