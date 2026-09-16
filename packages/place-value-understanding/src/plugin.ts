import type { MasterySignal, Plugin, QuestionPresentationResult } from "@learncoreskills/plugin-engine";

import { generatePlaceValueUnderstandingQuestion } from "./generate.js";
import { createRng } from "./rng.js";
import {
  COMPETENCY_ID,
  type Grade,
  type PlaceValueUnderstandingQuestion,
  type PlaceValueUnderstandingSession,
} from "./types.js";

/** Pure. Sources grade/questionId from the given question. */
export function createMasterySignal(
  question: PlaceValueUnderstandingQuestion,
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
 * Deterministic: same (grade, seed) always returns a deep-equal PlaceValueUnderstandingSession
 * with exactly 10 questions, all at the given grade.
 */
export function createSession(grade: Grade, seed: number): PlaceValueUnderstandingSession {
  const rng = createRng(seed);
  const questions: PlaceValueUnderstandingQuestion[] = [];
  for (let i = 0; i < 10; i++) {
    const subSeed = Math.floor(rng() * 0xffffffff);
    questions.push(generatePlaceValueUnderstandingQuestion(grade, subSeed));
  }
  return { grade, questions };
}

/** The Plugin implementation — trains math.place-value.understanding. */
export const placeValueUnderstandingPlugin: Plugin<PlaceValueUnderstandingQuestion, string> = {
  id: "place-value-understanding",
  competencyIds: [COMPETENCY_ID],
  generateQuestion(grade, seed) {
    return generatePlaceValueUnderstandingQuestion(grade, seed);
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
