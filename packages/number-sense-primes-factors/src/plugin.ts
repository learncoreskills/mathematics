import type { MasterySignal, Plugin, QuestionPresentationResult } from "@learncoreskills/plugin-engine";

import { generatePrimesFactorsQuestion } from "./generate.js";
import { createRng } from "./rng.js";
import {
  COMPETENCY_ID,
  type Grade,
  type PrimesFactorsQuestion,
  type PrimesFactorsSession,
} from "./types.js";

/**
 * Pure. Produces exactly the shared MasterySignal shape from 004-exercise-plugin-engine,
 * sourcing competencyId/grade/questionId from the given question.
 */
export function createMasterySignal(
  question: PrimesFactorsQuestion,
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
 * Deterministic: same (grade, seed) always returns a deep-equal PrimesFactorsSession with exactly
 * 10 questions, all at the given grade.
 */
export function createSession(grade: Grade, seed: number): PrimesFactorsSession {
  const rng = createRng(seed);
  const questions: PrimesFactorsQuestion[] = [];
  for (let i = 0; i < 10; i++) {
    const subSeed = Math.floor(rng() * 0xffffffff);
    questions.push(generatePrimesFactorsQuestion(grade, subSeed));
  }
  return { grade, questions };
}

/** The Plugin implementation — trains math.number-sense.primes-factors. */
export const numberSensePrimesFactorsPlugin: Plugin<PrimesFactorsQuestion, number | string> = {
  id: "number-sense-primes-factors",
  competencyIds: [COMPETENCY_ID],
  generateQuestion(grade, seed) {
    return generatePrimesFactorsQuestion(grade, seed);
  },
  validateAnswer(question, answer) {
    if (question.kind === "common-multiple") {
      return { correct: answer === question.numericAnswer };
    }
    return { correct: answer === question.correctOptionId };
  },
  toPresentation(question): QuestionPresentationResult {
    if (question.kind === "common-multiple") {
      const match = question.prompt.match(/of (\d+) and (\d+)/);
      const equation = match ? `LCM(${match[1]}, ${match[2]})` : question.prompt;
      return {
        presentation: { kind: "equation", equation },
        correctAnswer: question.numericAnswer!,
      };
    }
    return {
      presentation: { kind: "choice", prompt: question.prompt, options: question.options! },
      correctAnswer: question.correctOptionId!,
    };
  },
};
