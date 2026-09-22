import type {
  MasterySignal,
  Plugin,
  QuestionPresentationResult,
} from "@learncoreskills/plugin-engine";

import { createRng, randInt, shuffle } from "./rng.js";
import type {
  Grade,
  MatchingAnswer,
  MatchingContentEntry,
  MatchingPairOption,
  MatchingQuestion,
  MatchingQuestionPair,
  MatchingSession,
  MatchingTemplateConfig,
} from "./types.js";

export type { MatchingQuestion, MatchingSession, MatchingTemplateConfig };

export interface TemplateFactoryResult {
  plugin: Plugin<MatchingQuestion, MatchingAnswer>;
  createSession: (grade: Grade, seed: number) => MatchingSession;
  createMasterySignal: (
    raw: MatchingQuestion,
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
  bank: MatchingContentEntry[],
  grade: Grade,
): MatchingContentEntry[] {
  const entries = bank.filter((entry) => entry.grade === grade);
  if (entries.length === 0) {
    throw new Error(`no content bank entries for grade: ${grade}`);
  }
  return entries;
}

/** Builds the (unshuffled) left/right option pairs for one locale, sharing left/right ids across
 *  locales so an answer (keyed by id) is language-independent. */
function buildLocalePairs(
  pairs: { left: string; right: string }[],
  labels: "left" | "right",
): MatchingPairOption[] {
  const prefix = labels === "left" ? "l" : "r";
  return pairs.map((pair, i) => ({ id: `${prefix}${i}`, label: pair[labels] }));
}

/**
 * One MatchingQuestionPair per left item, right-side options shuffled by the given rng — same
 * shuffle order reused for both locales so the presented right-option order stays consistent
 * across languages.
 */
function buildQuestionPairs(
  pairs: { left: string; right: string }[],
  rng: () => number,
): MatchingQuestionPair[] {
  const lefts = buildLocalePairs(pairs, "left");
  const rights = buildLocalePairs(pairs, "right");
  const shuffledRights = shuffle(rng, rights);

  return lefts.map((left, i) => ({
    left,
    rightOptions: shuffledRights,
    correctRightId: rights[i]!.id,
  }));
}

/** Deterministic: same (config, grade, seed) always returns a deep-equal MatchingQuestion. */
function generateMatchingQuestion(
  config: MatchingTemplateConfig,
  grade: number,
  seed: number,
): MatchingQuestion {
  if (!isValidGrade(grade)) {
    throw new Error(`invalid grade: ${grade} (must be an integer in 1..5)`);
  }
  const entries = bankEntriesForGrade(config.bank, grade);
  const rng = createRng(seed);
  const entry = entries[randInt(rng, 0, entries.length - 1)]!;

  // Same rng stream drives both locales' shuffle so their right-option order matches 1:1.
  const shuffleSeed = Math.floor(rng() * 0xffffffff);
  const enRng = createRng(shuffleSeed);
  const frRng = createRng(shuffleSeed);

  return {
    id: `${config.pluginId}-${grade}-${seed}`,
    grade,
    en: { pairs: buildQuestionPairs(entry.en.pairs, enRng) },
    fr: { pairs: buildQuestionPairs(entry.fr.pairs, frRng) },
  };
}

/** Correct iff every left id maps to its paired right id (031 contract's matching section). */
function isCorrectMatching(question: MatchingQuestion, answer: MatchingAnswer): boolean {
  return question.en.pairs.every((pair) => answer[pair.left.id] === pair.correctRightId);
}

/**
 * Builds a fully-conformant Plugin + createSession/createMasterySignal trio from a per-item
 * matching content config, per the 031 template-factory contract.
 */
export function createMatchingPlugin(config: MatchingTemplateConfig): TemplateFactoryResult {
  const plugin: Plugin<MatchingQuestion, MatchingAnswer> = {
    id: config.pluginId,
    competencyIds: [config.competencyId],
    generateQuestion(grade, seed) {
      return generateMatchingQuestion(config, grade, seed);
    },
    validateAnswer(question, answer) {
      return { correct: isCorrectMatching(question, answer) };
    },
    toPresentation(question): QuestionPresentationResult {
      // Rendered as a choice-per-pair sequence to fit the QuestionPresentationResult union
      // (031 contract's matching section); this call surfaces the first pair. Callers that need
      // the full sequence should iterate question.en.pairs directly (each pair already carries a
      // stable left/rightOptions/correctRightId shape suitable for its own choice rendering).
      const firstPair = question.en.pairs[0]!;
      return {
        presentation: {
          kind: "choice",
          prompt: firstPair.left.label,
          options: firstPair.rightOptions,
        },
        correctAnswer: firstPair.correctRightId,
      };
    },
  };

  function createSession(grade: Grade, seed: number): MatchingSession {
    const rng = createRng(seed);
    const questions: MatchingQuestion[] = [];
    for (let i = 0; i < 10; i++) {
      const subSeed = Math.floor(rng() * 0xffffffff);
      questions.push(generateMatchingQuestion(config, grade, subSeed));
    }
    return { grade, questions };
  }

  function createMasterySignal(
    question: MatchingQuestion,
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
