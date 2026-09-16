import type { MasterySignal, Plugin, QuestionPresentationResult } from "@learncoreskills/plugin-engine";

import { generateSkipCountingQuestion } from "./generate.js";
import { createRng } from "./rng.js";
import type { Grade, SkipCountingQuestion, SkipCountingSession } from "./types.js";

export const COMPETENCY_ID = "math.number-sense.skip-counting";

/**
 * Pure. Produces exactly the shared MasterySignal shape from 004-exercise-plugin-engine,
 * sourcing competencyId/grade/questionId from the given question.
 */
export function createMasterySignal(
  question: SkipCountingQuestion,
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
 * Deterministic: same (grade, seed) always returns a deep-equal SkipCountingSession with exactly
 * 10 questions, all at the given grade.
 */
export function createSession(grade: Grade, seed: number): SkipCountingSession {
  const rng = createRng(seed);
  const questions: SkipCountingQuestion[] = [];
  for (let i = 0; i < 10; i++) {
    const subSeed = Math.floor(rng() * 0xffffffff);
    questions.push(generateSkipCountingQuestion(grade, subSeed));
  }
  return { grade, questions };
}

/** The Plugin implementation (004's contract) — trains math.number-sense.skip-counting. */
export const numberSenseSkipCountingPlugin: Plugin<SkipCountingQuestion, number> = {
  id: "number-sense-skip-counting",
  competencyIds: [COMPETENCY_ID],
  generateQuestion(grade, seed) {
    return generateSkipCountingQuestion(grade, seed);
  },
  validateAnswer(question, answer) {
    return { correct: answer === question.correctAnswer };
  },
  toPresentation(question): QuestionPresentationResult {
    return {
      presentation: {
        kind: "equation",
        equation: `${question.sequence[0]}, ${question.sequence[1]}, ${question.sequence[2]}`,
      },
      correctAnswer: question.correctAnswer,
    };
  },
};
