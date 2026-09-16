import type { MasterySignal, Plugin, QuestionPresentationResult } from "@learncoreskills/plugin-engine";

import { generateConcreteArithmeticQuestion } from "./generate.js";
import { createRng } from "./rng.js";
import {
  COMPETENCY_ID,
  type ConcreteArithmeticQuestion,
  type ConcreteArithmeticSession,
  type Grade,
} from "./types.js";

/** Pure. Sources grade/questionId from the given question. */
export function createMasterySignal(
  question: ConcreteArithmeticQuestion,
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
 * Deterministic: same (grade, seed) always returns a deep-equal ConcreteArithmeticSession with
 * exactly 10 questions, all at the given grade.
 */
export function createSession(grade: Grade, seed: number): ConcreteArithmeticSession {
  const rng = createRng(seed);
  const questions: ConcreteArithmeticQuestion[] = [];
  for (let i = 0; i < 10; i++) {
    const subSeed = Math.floor(rng() * 0xffffffff);
    questions.push(generateConcreteArithmeticQuestion(grade, subSeed));
  }
  return { grade, questions };
}

/** The Plugin implementation (contracts/baseline-plugin.contract.md) — trains math.addition.baseline-concrete. */
export const baselineConcreteAdditionSubtractionPlugin: Plugin<ConcreteArithmeticQuestion, number> = {
  id: "baseline-concrete-addition-subtraction",
  competencyIds: [COMPETENCY_ID],
  generateQuestion(grade, seed) {
    return generateConcreteArithmeticQuestion(grade, seed);
  },
  validateAnswer(question, answer) {
    return { correct: answer === question.correctAnswer };
  },
  toPresentation(question): QuestionPresentationResult {
    return {
      presentation: {
        kind: "equation",
        equation: `${question.emoji.repeat(question.leftCount)} ${question.operator} ${question.emoji.repeat(question.rightCount)}`,
      },
      correctAnswer: question.correctAnswer,
    };
  },
};
