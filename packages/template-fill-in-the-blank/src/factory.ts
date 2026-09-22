import type {
  MasterySignal,
  Plugin,
  QuestionPresentationResult,
} from "@learncoreskills/plugin-engine";

import { createRng, randInt } from "./rng.js";
import type {
  FillInBlankContentEntry,
  FillInBlankQuestion,
  FillInBlankSession,
  FillInBlankTemplateConfig,
  Grade,
} from "./types.js";

export type { FillInBlankQuestion, FillInBlankSession, FillInBlankTemplateConfig };

export interface TemplateFactoryResult {
  plugin: Plugin<FillInBlankQuestion, string>;
  createSession: (grade: Grade, seed: number) => FillInBlankSession;
  createMasterySignal: (
    raw: FillInBlankQuestion,
    correct: boolean,
    timeMs: number,
    timestamp: number,
    endReason?: "correct" | "wrong-answer" | "timeout",
  ) => MasterySignal;
}

function isValidGrade(grade: number): grade is Grade {
  return Number.isInteger(grade) && grade >= 1 && grade <= 5;
}

function bankEntriesForGrade(
  bank: FillInBlankContentEntry[],
  grade: Grade,
): FillInBlankContentEntry[] {
  const entries = bank.filter((entry) => entry.grade === grade);
  if (entries.length === 0) {
    throw new Error(`no content bank entries for grade: ${grade}`);
  }
  return entries;
}

/** Deterministic: same (config, grade, seed) always returns a deep-equal FillInBlankQuestion. */
function generateFillInBlankQuestion(
  config: FillInBlankTemplateConfig,
  grade: number,
  seed: number,
): FillInBlankQuestion {
  if (!isValidGrade(grade)) {
    throw new Error(`invalid grade: ${grade} (must be an integer in 1..5)`);
  }
  const entries = bankEntriesForGrade(config.bank, grade);
  const rng = createRng(seed);
  const entry = entries[randInt(rng, 0, entries.length - 1)]!;

  return {
    id: `${config.pluginId}-${grade}-${seed}`,
    grade,
    en: { promptWithBlank: entry.en.promptWithBlank, answer: entry.en.answer },
    fr: { promptWithBlank: entry.fr.promptWithBlank, answer: entry.fr.answer },
  };
}

/** Case-insensitive, trimmed exact match, per the 031 contract's fill-in-the-blank section. */
function isCorrectAnswer(expected: string, answer: string): boolean {
  return expected.trim().toLowerCase() === answer.trim().toLowerCase();
}

/**
 * Builds a fully-conformant Plugin + createSession/createMasterySignal trio from a per-item
 * fill-in-the-blank content config, per the 031 template-factory contract.
 */
export function createFillInBlankPlugin(
  config: FillInBlankTemplateConfig,
): TemplateFactoryResult {
  const plugin: Plugin<FillInBlankQuestion, string> = {
    id: config.pluginId,
    competencyIds: [config.competencyId],
    generateQuestion(grade, seed) {
      return generateFillInBlankQuestion(config, grade, seed);
    },
    validateAnswer(question, answer) {
      // validateAnswer has no locale parameter (Plugin contract), so both language variants'
      // answers are accepted — a learner presented the French content must not be marked wrong
      // for answering in French.
      return {
        correct:
          isCorrectAnswer(question.en.answer, answer) ||
          isCorrectAnswer(question.fr.answer, answer),
      };
    },
    toPresentation(question): QuestionPresentationResult {
      return {
        presentation: { kind: "equation", equation: question.en.promptWithBlank },
        correctAnswer: question.en.answer,
      };
    },
  };

  function createSession(grade: Grade, seed: number): FillInBlankSession {
    const rng = createRng(seed);
    const questions: FillInBlankQuestion[] = [];
    for (let i = 0; i < 10; i++) {
      const subSeed = Math.floor(rng() * 0xffffffff);
      questions.push(generateFillInBlankQuestion(config, grade, subSeed));
    }
    return { grade, questions };
  }

  function createMasterySignal(
    question: FillInBlankQuestion,
    correct: boolean,
    timeMs: number,
    timestamp: number,
    endReason?: "correct" | "wrong-answer" | "timeout",
  ): MasterySignal {
    return {
      competencyId: config.competencyId,
      grade: question.grade,
      correct,
      timeMs,
      timestamp,
      questionId: question.id,
      ...(endReason && { endReason }),
    };
  }

  return { plugin, createSession, createMasterySignal };
}
