import type { MasterySignal, Plugin, QuestionPresentationResult } from "@learncoreskills/plugin-engine";

import { generateOrdinalsQuestion } from "./generate.js";
import { createRng } from "./rng.js";
import { COMPETENCY_ID, type Grade, type OrdinalsQuestion, type OrdinalsSession } from "./types.js";

/** Pure. Sources grade/questionId from the given question. */
export function createMasterySignal(
  question: OrdinalsQuestion,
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
 * Deterministic: same (grade, seed) always returns a deep-equal OrdinalsSession with exactly 10
 * questions, all at the given grade.
 */
export function createSession(grade: Grade, seed: number): OrdinalsSession {
  const rng = createRng(seed);
  const questions: OrdinalsQuestion[] = [];
  for (let i = 0; i < 10; i++) {
    const subSeed = Math.floor(rng() * 0xffffffff);
    questions.push(generateOrdinalsQuestion(grade, subSeed));
  }
  return { grade, questions };
}

/** The Plugin implementation — trains math.number-sense.ordinals. */
export const numberSenseOrdinalsPlugin: Plugin<OrdinalsQuestion, string> = {
  id: "number-sense-ordinals",
  competencyIds: [COMPETENCY_ID],
  generateQuestion(grade, seed) {
    return generateOrdinalsQuestion(grade, seed);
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
