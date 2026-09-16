import type { MasterySignal, Plugin, QuestionPresentationResult } from "@learncoreskills/plugin-engine";

import { generateRoundingQuestion } from "./generate.js";
import { createRng } from "./rng.js";
import {
  COMPETENCY_ID,
  type Grade,
  type RoundingQuestion,
  type RoundingSession,
} from "./types.js";

/** Pure. Sources grade/questionId from the given question. */
export function createMasterySignal(
  question: RoundingQuestion,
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
 * Deterministic: same (grade, seed) always returns a deep-equal RoundingSession with exactly 10
 * questions, all at the given grade.
 */
export function createSession(grade: Grade, seed: number): RoundingSession {
  const rng = createRng(seed);
  const questions: RoundingQuestion[] = [];
  for (let i = 0; i < 10; i++) {
    const subSeed = Math.floor(rng() * 0xffffffff);
    questions.push(generateRoundingQuestion(grade, subSeed));
  }
  return { grade, questions };
}

/** The Plugin implementation — trains math.place-value.rounding. */
export const placeValueRoundingPlugin: Plugin<RoundingQuestion, string> = {
  id: "place-value-rounding",
  competencyIds: [COMPETENCY_ID],
  generateQuestion(grade, seed) {
    return generateRoundingQuestion(grade, seed);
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
