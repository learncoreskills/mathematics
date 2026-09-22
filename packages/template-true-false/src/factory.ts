import type {
  MasterySignal,
  Plugin,
  QuestionPresentationResult,
} from "@learncoreskills/plugin-engine";

import { createRng, randInt } from "./rng.js";
import type {
  Grade,
  TrueFalseContentEntry,
  TrueFalseQuestion,
  TrueFalseSession,
  TrueFalseTemplateConfig,
} from "./types.js";

export type { TrueFalseQuestion, TrueFalseSession, TrueFalseTemplateConfig };

export interface TemplateFactoryResult {
  plugin: Plugin<TrueFalseQuestion, string>;
  createSession: (grade: Grade, seed: number) => TrueFalseSession;
  createMasterySignal: (
    raw: TrueFalseQuestion,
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
  bank: TrueFalseContentEntry[],
  grade: Grade,
): TrueFalseContentEntry[] {
  const entries = bank.filter((entry) => entry.grade === grade);
  if (entries.length === 0) {
    throw new Error(`no content bank entries for grade: ${grade}`);
  }
  return entries;
}

/** Deterministic: same (config, grade, seed) always returns a deep-equal TrueFalseQuestion. */
function generateTrueFalseQuestion(
  config: TrueFalseTemplateConfig,
  grade: number,
  seed: number,
): TrueFalseQuestion {
  if (!isValidGrade(grade)) {
    throw new Error(`invalid grade: ${grade} (must be an integer in 1..5)`);
  }
  const entries = bankEntriesForGrade(config.bank, grade);
  const rng = createRng(seed);
  const entry = entries[randInt(rng, 0, entries.length - 1)]!;

  return {
    id: `${config.pluginId}-${grade}-${seed}`,
    grade,
    en: { statement: entry.en.statement },
    fr: { statement: entry.fr.statement },
    isTrue: entry.en.isTrue,
  };
}

/**
 * Builds a fully-conformant Plugin + createSession/createMasterySignal trio from a per-item
 * true/false content config, per the 031 template-factory contract. `validateAnswer`'s `answer`
 * is `"true"` or `"false"`, rendered as a 2-option choice presentation.
 */
export function createTrueFalsePlugin(config: TrueFalseTemplateConfig): TemplateFactoryResult {
  const plugin: Plugin<TrueFalseQuestion, string> = {
    id: config.pluginId,
    competencyIds: [config.competencyId],
    generateQuestion(grade, seed) {
      return generateTrueFalseQuestion(config, grade, seed);
    },
    validateAnswer(question, answer) {
      return { correct: (answer === "true") === question.isTrue };
    },
    toPresentation(question): QuestionPresentationResult {
      return {
        presentation: {
          kind: "choice",
          prompt: question.en.statement,
          options: [
            { id: "true", label: "True" },
            { id: "false", label: "False" },
          ],
        },
        correctAnswer: question.isTrue ? "true" : "false",
      };
    },
  };

  function createSession(grade: Grade, seed: number): TrueFalseSession {
    const rng = createRng(seed);
    const questions: TrueFalseQuestion[] = [];
    for (let i = 0; i < 10; i++) {
      const subSeed = Math.floor(rng() * 0xffffffff);
      questions.push(generateTrueFalseQuestion(config, grade, subSeed));
    }
    return { grade, questions };
  }

  function createMasterySignal(
    question: TrueFalseQuestion,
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
