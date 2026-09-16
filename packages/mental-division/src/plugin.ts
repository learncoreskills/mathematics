import type { MasterySignal, Plugin, QuestionPresentationResult } from "@learncoreskills/plugin-engine";

import { generateDivisionQuestion } from "./generate.js";
import { createRng } from "./rng.js";
import type { DivisionQuestion, DivisionSession, Grade } from "./types.js";

const COMPETENCY_ID = "math.division.mental";

/**
 * Pure. Produces exactly the shared MasterySignal shape from 004-exercise-plugin-engine,
 * sourcing competencyId/grade/questionId from the given question.
 */
export function createMasterySignal(
  question: DivisionQuestion,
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
 * Deterministic: same (grade, seed) always returns a deep-equal DivisionSession with exactly 10
 * questions, all at the given grade.
 */
export function createSession(grade: Grade, seed: number): DivisionSession {
  const rng = createRng(seed);
  const questions: DivisionQuestion[] = [];
  for (let i = 0; i < 10; i++) {
    const subSeed = Math.floor(rng() * 0xffffffff);
    questions.push(generateDivisionQuestion(grade, subSeed));
  }
  return { grade, questions };
}

/** The Plugin implementation (004's contract) — trains math.division.mental. */
export const mentalDivisionPlugin: Plugin<DivisionQuestion, number> = {
  id: "mental-division",
  competencyIds: [COMPETENCY_ID],
  generateQuestion(grade, seed) {
    return generateDivisionQuestion(grade, seed);
  },
  validateAnswer(question, answer) {
    return { correct: answer === question.correctQuotient };
  },
  toPresentation(question): QuestionPresentationResult {
    return {
      presentation: { kind: "equation", equation: `${question.dividend} ÷ ${question.divisor}` },
      correctAnswer: question.correctQuotient,
    };
  },
};
