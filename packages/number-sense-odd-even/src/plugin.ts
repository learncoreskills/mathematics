import type { MasterySignal, Plugin, QuestionPresentationResult } from "@learncoreskills/plugin-engine";

import { generateOddEvenQuestion } from "./generate.js";
import { createRng } from "./rng.js";
import {
  COMPETENCY_ID,
  type Grade,
  type OddEvenQuestion,
  type OddEvenSession,
} from "./types.js";

/** Pure. Sources grade/questionId from the given question. */
export function createMasterySignal(
  question: OddEvenQuestion,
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
 * Deterministic: same (grade, seed) always returns a deep-equal OddEvenSession with exactly 10
 * questions, all at the given grade.
 */
export function createSession(grade: Grade, seed: number): OddEvenSession {
  const rng = createRng(seed);
  const questions: OddEvenQuestion[] = [];
  for (let i = 0; i < 10; i++) {
    const subSeed = Math.floor(rng() * 0xffffffff);
    questions.push(generateOddEvenQuestion(grade, subSeed));
  }
  return { grade, questions };
}

/** The Plugin implementation — trains math.number-sense.odd-even. */
export const numberSenseOddEvenPlugin: Plugin<OddEvenQuestion, string> = {
  id: "number-sense-odd-even",
  competencyIds: [COMPETENCY_ID],
  generateQuestion(grade, seed) {
    return generateOddEvenQuestion(grade, seed);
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
