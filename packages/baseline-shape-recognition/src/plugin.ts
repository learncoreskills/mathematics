import type { MasterySignal, Plugin, QuestionPresentationResult } from "@learncoreskills/plugin-engine";

import { generateShapeRecognitionQuestion } from "./generate.js";
import { createRng } from "./rng.js";
import {
  COMPETENCY_ID,
  type Grade,
  type ShapeRecognitionQuestion,
  type ShapeRecognitionSession,
} from "./types.js";

/** Pure. Sources grade/questionId from the given question. */
export function createMasterySignal(
  question: ShapeRecognitionQuestion,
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
 * Deterministic: same (grade, seed) always returns a deep-equal ShapeRecognitionSession with
 * exactly 10 questions, all at the given grade.
 */
export function createSession(grade: Grade, seed: number): ShapeRecognitionSession {
  const rng = createRng(seed);
  const questions: ShapeRecognitionQuestion[] = [];
  for (let i = 0; i < 10; i++) {
    const subSeed = Math.floor(rng() * 0xffffffff);
    questions.push(generateShapeRecognitionQuestion(grade, subSeed));
  }
  return { grade, questions };
}

/** The Plugin implementation (contracts/baseline-plugin.contract.md) — trains math.geometry.baseline-shapes. */
export const baselineShapeRecognitionPlugin: Plugin<ShapeRecognitionQuestion, string> = {
  id: "baseline-shape-recognition",
  competencyIds: [COMPETENCY_ID],
  generateQuestion(grade, seed) {
    return generateShapeRecognitionQuestion(grade, seed);
  },
  validateAnswer(question, answer) {
    return { correct: answer === question.correctOptionId };
  },
  toPresentation(question): QuestionPresentationResult {
    return {
      presentation: {
        kind: "choice",
        prompt: `${question.emoji} — what shape is this?`,
        options: question.options,
      },
      correctAnswer: question.correctOptionId,
    };
  },
};
