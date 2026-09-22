import type {
  MasterySignal,
  Plugin,
  QuestionPresentationResult,
} from "@learncoreskills/plugin-engine";

import { createRng, randInt } from "./rng.js";
import type {
  Grade,
  NumericAnswerContentEntry,
  NumericAnswerQuestion,
  NumericAnswerSession,
  NumericAnswerTemplateConfig,
} from "./types.js";

export type { NumericAnswerQuestion, NumericAnswerSession, NumericAnswerTemplateConfig };

export interface TemplateFactoryResult {
  plugin: Plugin<NumericAnswerQuestion, number>;
  createSession: (grade: Grade, seed: number) => NumericAnswerSession;
  createMasterySignal: (
    raw: NumericAnswerQuestion,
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
  bank: NumericAnswerContentEntry[],
  grade: Grade,
): NumericAnswerContentEntry[] {
  const entries = bank.filter((entry) => entry.grade === grade);
  if (entries.length === 0) {
    throw new Error(`no content bank entries for grade: ${grade}`);
  }
  return entries;
}

/** Deterministic: same (config, grade, seed) always returns a deep-equal NumericAnswerQuestion. */
function generateNumericAnswerQuestion(
  config: NumericAnswerTemplateConfig,
  grade: number,
  seed: number,
): NumericAnswerQuestion {
  if (!isValidGrade(grade)) {
    throw new Error(`invalid grade: ${grade} (must be an integer in 1..5)`);
  }
  const entries = bankEntriesForGrade(config.bank, grade);
  const rng = createRng(seed);
  const entry = entries[randInt(rng, 0, entries.length - 1)]!;

  return {
    id: `${config.pluginId}-${grade}-${seed}`,
    grade,
    en: { prompt: entry.en.prompt },
    fr: { prompt: entry.fr.prompt },
    correctValue: entry.correctValue,
  };
}

/**
 * Builds a fully-conformant Plugin + createSession/createMasterySignal trio from a per-item
 * numeric-answer content config, per the 031 template-factory contract. `validateAnswer`'s
 * `answer` is an exact numeric match against `correctValue`.
 */
export function createNumericAnswerPlugin(
  config: NumericAnswerTemplateConfig,
): TemplateFactoryResult {
  const plugin: Plugin<NumericAnswerQuestion, number> = {
    id: config.pluginId,
    competencyIds: [config.competencyId],
    generateQuestion(grade, seed) {
      return generateNumericAnswerQuestion(config, grade, seed);
    },
    validateAnswer(question, answer) {
      return { correct: answer === question.correctValue };
    },
    toPresentation(question): QuestionPresentationResult {
      return {
        presentation: { kind: "equation", equation: question.en.prompt },
        correctAnswer: question.correctValue,
      };
    },
  };

  function createSession(grade: Grade, seed: number): NumericAnswerSession {
    const rng = createRng(seed);
    const questions: NumericAnswerQuestion[] = [];
    for (let i = 0; i < 10; i++) {
      const subSeed = Math.floor(rng() * 0xffffffff);
      questions.push(generateNumericAnswerQuestion(config, grade, subSeed));
    }
    return { grade, questions };
  }

  function createMasterySignal(
    question: NumericAnswerQuestion,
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
