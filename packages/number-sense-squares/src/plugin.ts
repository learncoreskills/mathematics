import type { MasterySignal, Plugin, QuestionPresentationResult } from "@learncoreskills/plugin-engine";

import { generateSquaresQuestion } from "./generate.js";
import { createRng } from "./rng.js";
import type { Grade, SquaresQuestion, SquaresSession } from "./types.js";

export const COMPETENCY_ID = "math.number-sense.squares";

/**
 * Pure. Produces exactly the shared MasterySignal shape from 004-exercise-plugin-engine,
 * sourcing competencyId/grade/questionId from the given question.
 */
export function createMasterySignal(
  question: SquaresQuestion,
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
 * Deterministic: same (grade, seed) always returns a deep-equal SquaresSession with exactly 10
 * questions, all at the given grade.
 */
export function createSession(grade: Grade, seed: number): SquaresSession {
  const rng = createRng(seed);
  const questions: SquaresQuestion[] = [];
  for (let i = 0; i < 10; i++) {
    const subSeed = Math.floor(rng() * 0xffffffff);
    questions.push(generateSquaresQuestion(grade, subSeed));
  }
  return { grade, questions };
}

/** The Plugin implementation (004's contract) — trains math.number-sense.squares. */
export const numberSenseSquaresPlugin: Plugin<SquaresQuestion, number | string> = {
  id: "number-sense-squares",
  competencyIds: [COMPETENCY_ID],
  generateQuestion(grade, seed) {
    return generateSquaresQuestion(grade, seed);
  },
  validateAnswer(question, answer) {
    switch (question.kind) {
      case "recall":
        return { correct: answer === question.numericAnswer };
      case "recognize":
        return { correct: answer === question.correctOptionId };
    }
  },
  toPresentation(question): QuestionPresentationResult {
    if (question.kind === "recall") {
      const n = Math.sqrt(question.numericAnswer!);
      return {
        presentation: { kind: "equation", equation: `${n} × ${n}` },
        correctAnswer: question.numericAnswer!,
      };
    }
    return {
      presentation: { kind: "choice", prompt: question.prompt, options: question.options! },
      correctAnswer: question.correctOptionId!,
    };
  },
};
