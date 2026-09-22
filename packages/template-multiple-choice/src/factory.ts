import type {
  MasterySignal,
  Plugin,
  QuestionPresentationResult,
} from "@learncoreskills/plugin-engine";

import { createRng, randInt, shuffle } from "./rng.js";
import type {
  Grade,
  MultipleChoiceContentEntry,
  MultipleChoiceQuestion,
  MultipleChoiceSession,
  MultipleChoiceTemplateConfig,
  QuestionOption,
} from "./types.js";

export type { MultipleChoiceQuestion, MultipleChoiceSession, MultipleChoiceTemplateConfig };

export interface TemplateFactoryResult {
  plugin: Plugin<MultipleChoiceQuestion, string>;
  createSession: (grade: Grade, seed: number) => MultipleChoiceSession;
  createMasterySignal: (
    raw: MultipleChoiceQuestion,
    correct: boolean,
    timeMs: number,
    timestamp: number,
    endReason?: "correct" | "wrong-answer" | "timeout",
  ) => MasterySignal;
}

function isValidGrade(grade: number): grade is Grade {
  return Number.isInteger(grade) && grade >= 1 && grade <= 5;
}

/**
 * Rejects a grade outside 1..5 (031 contract invariant 2), then rejects one the config's own bank
 * has no content for (a Grade 1-5 competency need not span every grade in the scale).
 */
function bankEntriesForGrade(
  bank: MultipleChoiceContentEntry[],
  grade: Grade,
): MultipleChoiceContentEntry[] {
  const entries = bank.filter((entry) => entry.grade === grade);
  if (entries.length === 0) {
    throw new Error(`no content bank entries for grade: ${grade}`);
  }
  return entries;
}

/** Builds one letter-based option id ("a", "b", "c", ...) per option index. */
function optionIds(count: number): string[] {
  return Array.from({ length: count }, (_, i) => String.fromCharCode(97 + i));
}

function toQuestionOptions(labels: string[], ids: string[]): QuestionOption[] {
  return labels.map((label, i) => ({ id: ids[i]!, label }));
}

/**
 * Deterministic: same (config, grade, seed) always returns a deep-equal MultipleChoiceQuestion.
 * Option order MAY be shuffled per-question using the local RNG; correctness is tracked by id, not
 * position (031 contract invariant 1 & multiple-choice section).
 */
function generateMultipleChoiceQuestion(
  config: MultipleChoiceTemplateConfig,
  grade: number,
  seed: number,
): MultipleChoiceQuestion {
  if (!isValidGrade(grade)) {
    throw new Error(`invalid grade: ${grade} (must be an integer in 1..5)`);
  }
  const entries = bankEntriesForGrade(config.bank, grade);
  const rng = createRng(seed);
  const entry = entries[randInt(rng, 0, entries.length - 1)]!;

  const ids = optionIds(entry.en.options.length);
  const order = shuffle(rng, ids);

  const enShuffled = order.map((id) => entry.en.options[ids.indexOf(id)]!);
  const frShuffled = order.map((id) => entry.fr.options[ids.indexOf(id)]!);
  const correctId = ids[entry.en.correctIndex]!;

  return {
    id: `${config.pluginId}-${grade}-${seed}`,
    grade,
    en: { prompt: entry.en.prompt, options: toQuestionOptions(enShuffled, order) },
    fr: { prompt: entry.fr.prompt, options: toQuestionOptions(frShuffled, order) },
    correctOptionId: correctId,
  };
}

/**
 * Builds a fully-conformant Plugin + createSession/createMasterySignal trio from a per-item
 * multiple-choice content config, per the 031 template-factory contract.
 */
export function createMultipleChoicePlugin(
  config: MultipleChoiceTemplateConfig,
): TemplateFactoryResult {
  const plugin: Plugin<MultipleChoiceQuestion, string> = {
    id: config.pluginId,
    competencyIds: [config.competencyId],
    generateQuestion(grade, seed) {
      return generateMultipleChoiceQuestion(config, grade as Grade, seed);
    },
    validateAnswer(question, answer) {
      return { correct: answer === question.correctOptionId };
    },
    toPresentation(question): QuestionPresentationResult {
      return {
        presentation: {
          kind: "choice",
          prompt: question.en.prompt,
          options: question.en.options,
        },
        correctAnswer: question.correctOptionId,
      };
    },
  };

  function createSession(grade: Grade, seed: number): MultipleChoiceSession {
    const rng = createRng(seed);
    const questions: MultipleChoiceQuestion[] = [];
    for (let i = 0; i < 10; i++) {
      const subSeed = Math.floor(rng() * 0xffffffff);
      questions.push(generateMultipleChoiceQuestion(config, grade, subSeed));
    }
    return { grade, questions };
  }

  function createMasterySignal(
    question: MultipleChoiceQuestion,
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
