import type { MasterySignal, Plugin, QuestionPresentationResult } from "@learncoreskills/plugin-engine";

import { generateCalendarTimeBasicsQuestion } from "./generate.js";
import { createRng } from "./rng.js";
import {
  DAYS_OF_WEEK_COMPETENCY_ID,
  DAY_ORDER_COMPETENCY_ID,
  type CalendarTimeBasicsQuestion,
  type CalendarTimeBasicsSession,
  type Grade,
} from "./types.js";

/** Pure. competencyId varies per question `kind` (contract rule 5). */
export function createMasterySignal(
  question: CalendarTimeBasicsQuestion,
  correct: boolean,
  timeMs: number,
  timestamp: number,
  endReason?: "correct" | "wrong-answer" | "timeout",
): MasterySignal {
  return {
    competencyId: question.competencyId,
    grade: question.grade,
    correct,
    timeMs,
    timestamp,
    questionId: question.id,
    ...(endReason && { endReason }),
  };
}

/**
 * Deterministic: same (grade, seed) always returns a deep-equal CalendarTimeBasicsSession with
 * exactly 10 questions, all at the given grade.
 */
export function createSession(grade: Grade, seed: number): CalendarTimeBasicsSession {
  const rng = createRng(seed);
  const questions: CalendarTimeBasicsQuestion[] = [];
  for (let i = 0; i < 10; i++) {
    const subSeed = Math.floor(rng() * 0xffffffff);
    questions.push(generateCalendarTimeBasicsQuestion(grade, subSeed));
  }
  return { grade, questions };
}

/** The Plugin implementation (contracts/baseline-plugin.contract.md) — trains the two calendar/time baseline competencies. */
export const baselineCalendarTimeBasicsPlugin: Plugin<CalendarTimeBasicsQuestion, string> = {
  id: "baseline-calendar-time-basics",
  competencyIds: [DAY_ORDER_COMPETENCY_ID, DAYS_OF_WEEK_COMPETENCY_ID],
  generateQuestion(grade, seed) {
    return generateCalendarTimeBasicsQuestion(grade, seed);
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
