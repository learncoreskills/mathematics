import type { MasterySignal, Plugin, QuestionPresentationResult } from "@learncoreskills/plugin-engine";

import { generateCountingRangeQuestion } from "./generate.js";
import { createRng } from "./rng.js";
import { COMPETENCY_ID, type CountingRangeQuestion, type CountingRangeSession, type Grade } from "./types.js";

/**
 * Pure. Produces exactly the shared MasterySignal shape from 004-exercise-plugin-engine,
 * sourcing competencyId/grade/questionId from the given question.
 */
export function createMasterySignal(
  question: CountingRangeQuestion,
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
 * Deterministic: same (grade, seed) always returns a deep-equal CountingRangeSession with exactly
 * 10 questions, all at the given grade.
 */
export function createSession(grade: Grade, seed: number): CountingRangeSession {
  const rng = createRng(seed);
  const questions: CountingRangeQuestion[] = [];
  for (let i = 0; i < 10; i++) {
    const subSeed = Math.floor(rng() * 0xffffffff);
    questions.push(generateCountingRangeQuestion(grade, subSeed));
  }
  return { grade, questions };
}

/** The Plugin implementation — trains math.number-sense.counting-range. */
export const numberSenseCountingRangePlugin: Plugin<CountingRangeQuestion, number | string> = {
  id: "number-sense-counting-range",
  competencyIds: [COMPETENCY_ID],
  generateQuestion(grade, seed) {
    return generateCountingRangeQuestion(grade, seed);
  },
  validateAnswer(question, answer) {
    if (question.kind === "compare") {
      return { correct: answer === question.correctOptionId };
    }
    return { correct: answer === question.numericAnswer };
  },
  toPresentation(question): QuestionPresentationResult {
    if (question.kind === "compare") {
      return {
        presentation: { kind: "choice", prompt: question.prompt, options: question.options! },
        correctAnswer: question.correctOptionId!,
      };
    }
    // "next"/"previous": reframe as a bare arithmetic expression so the UI's fixed
    // "{equation} = ?" rendering reads naturally (no embedded question mark).
    const n = question.kind === "next" ? question.numericAnswer! - 1 : question.numericAnswer! + 1;
    const equation = question.kind === "next" ? `${n} + 1` : `${n} - 1`;
    return {
      presentation: { kind: "equation", equation },
      correctAnswer: question.numericAnswer!,
    };
  },
};
