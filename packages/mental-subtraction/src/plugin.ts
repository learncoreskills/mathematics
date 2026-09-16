import type { MasterySignal, Plugin, QuestionPresentationResult } from "@learncoreskills/plugin-engine";

import { generateSubtractionQuestion } from "./generate.js";
import { createRng } from "./rng.js";
import type { SubtractionQuestion, SubtractionSession, Grade } from "./types.js";

const COMPETENCY_ID = "math.subtraction.mental";

/**
 * Pure. Produces exactly the shared MasterySignal shape from 004-exercise-plugin-engine,
 * sourcing competencyId/grade/questionId from the given question.
 */
export function createMasterySignal(
  question: SubtractionQuestion,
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
 * Deterministic: same (grade, seed) always returns a deep-equal SubtractionSession with exactly 10
 * questions, all at the given grade.
 */
export function createSession(grade: Grade, seed: number): SubtractionSession {
  const rng = createRng(seed);
  const questions: SubtractionQuestion[] = [];
  for (let i = 0; i < 10; i++) {
    const subSeed = Math.floor(rng() * 0xffffffff);
    questions.push(generateSubtractionQuestion(grade, subSeed));
  }
  return { grade, questions };
}

/** The Plugin implementation (004's contract) — trains math.subtraction.mental. */
export const mentalSubtractionPlugin: Plugin<SubtractionQuestion, number> = {
  id: "mental-subtraction",
  competencyIds: [COMPETENCY_ID],
  generateQuestion(grade, seed) {
    return generateSubtractionQuestion(grade, seed);
  },
  validateAnswer(question, answer) {
    return { correct: answer === question.correctDifference };
  },
  toPresentation(question): QuestionPresentationResult {
    return {
      presentation: { kind: "equation", equation: `${question.minuend} - ${question.subtrahend}` },
      correctAnswer: question.correctDifference,
    };
  },
};
