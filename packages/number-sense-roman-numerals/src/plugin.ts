import type { MasterySignal, Plugin, QuestionPresentationResult } from "@learncoreskills/plugin-engine";

import { generateRomanNumeralsQuestion } from "./generate.js";
import { createRng } from "./rng.js";
import {
  COMPETENCY_ID,
  type Grade,
  type RomanNumeralsQuestion,
  type RomanNumeralsSession,
} from "./types.js";

/** Pure. Sources grade/questionId from the given question. */
export function createMasterySignal(
  question: RomanNumeralsQuestion,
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
 * Deterministic: same (grade, seed) always returns a deep-equal RomanNumeralsSession with
 * exactly 10 questions, all at the given grade.
 */
export function createSession(grade: Grade, seed: number): RomanNumeralsSession {
  const rng = createRng(seed);
  const questions: RomanNumeralsQuestion[] = [];
  for (let i = 0; i < 10; i++) {
    const subSeed = Math.floor(rng() * 0xffffffff);
    questions.push(generateRomanNumeralsQuestion(grade, subSeed));
  }
  return { grade, questions };
}

/** The Plugin implementation — trains math.number-sense.roman-numerals. */
export const numberSenseRomanNumeralsPlugin: Plugin<RomanNumeralsQuestion, string> = {
  id: "number-sense-roman-numerals",
  competencyIds: [COMPETENCY_ID],
  generateQuestion(grade, seed) {
    return generateRomanNumeralsQuestion(grade, seed);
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
