import type { MasterySignal, Plugin, QuestionPresentationResult } from "@learncoreskills/plugin-engine";

import { generatePowersOfTenQuestion } from "./generate.js";
import { createRng } from "./rng.js";
import type { Grade, PowersOfTenQuestion, PowersOfTenSession } from "./types.js";

export const COMPETENCY_ID = "math.place-value.powers-of-ten";

/**
 * Pure. Produces exactly the shared MasterySignal shape from 004-exercise-plugin-engine,
 * sourcing competencyId/grade/questionId from the given question.
 */
export function createMasterySignal(
  question: PowersOfTenQuestion,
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
 * Deterministic: same (grade, seed) always returns a deep-equal PowersOfTenSession with exactly
 * 10 questions, all at the given grade.
 */
export function createSession(grade: Grade, seed: number): PowersOfTenSession {
  const rng = createRng(seed);
  const questions: PowersOfTenQuestion[] = [];
  for (let i = 0; i < 10; i++) {
    const subSeed = Math.floor(rng() * 0xffffffff);
    questions.push(generatePowersOfTenQuestion(grade, subSeed));
  }
  return { grade, questions };
}

/** The Plugin implementation (004's contract) — trains math.place-value.powers-of-ten. */
export const placeValuePowersOfTenPlugin: Plugin<PowersOfTenQuestion, number> = {
  id: "place-value-powers-of-ten",
  competencyIds: [COMPETENCY_ID],
  generateQuestion(grade, seed) {
    return generatePowersOfTenQuestion(grade, seed);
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
