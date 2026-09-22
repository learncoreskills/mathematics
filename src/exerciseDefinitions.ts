import type { Competency } from "@learncoreskills/competency-model";
import {
  createMasterySignal as createBaselineCalendarTimeBasicsMasterySignal,
  createSession as createBaselineCalendarTimeBasicsSession,
} from "@learncoreskills/baseline-calendar-time-basics";
import {
  createMasterySignal as createBaselineConcreteArithmeticMasterySignal,
  createSession as createBaselineConcreteArithmeticSession,
} from "@learncoreskills/baseline-concrete-addition-subtraction";
import {
  createMasterySignal as createBaselineCountingQuantitiesMasterySignal,
  createSession as createBaselineCountingQuantitiesSession,
} from "@learncoreskills/baseline-counting-quantities";
import {
  createMasterySignal as createBaselineDirectComparisonMasterySignal,
  createSession as createBaselineDirectComparisonSession,
} from "@learncoreskills/baseline-direct-comparison";
import {
  createMasterySignal as createBaselinePositionalLanguageMasterySignal,
  createSession as createBaselinePositionalLanguageSession,
} from "@learncoreskills/baseline-positional-language";
import {
  createMasterySignal as createBaselineShapeRecognitionMasterySignal,
  createSession as createBaselineShapeRecognitionSession,
} from "@learncoreskills/baseline-shape-recognition";
import {
  createMasterySignal as createAdditionMasterySignal,
  createSession as createAdditionSession,
} from "@learncoreskills/mental-addition";
import {
  createMasterySignal as createDivisionMasterySignal,
  createSession as createDivisionSession,
} from "@learncoreskills/mental-division";
import {
  createMasterySignal as createMultiplicationMasterySignal,
  createSession as createMultiplicationSession,
} from "@learncoreskills/mental-multiplication";
import {
  createMasterySignal as createSubtractionMasterySignal,
  createSession as createSubtractionSession,
} from "@learncoreskills/mental-subtraction";
import {
  createMasterySignal as createNumberSenseCountingRangeMasterySignal,
  createSession as createNumberSenseCountingRangeSession,
} from "@learncoreskills/number-sense-counting-range";
import {
  createMasterySignal as createNumberSenseNegativeNumbersMasterySignal,
  createSession as createNumberSenseNegativeNumbersSession,
} from "@learncoreskills/number-sense-negative-numbers";
import {
  createMasterySignal as createNumberSenseOddEvenMasterySignal,
  createSession as createNumberSenseOddEvenSession,
} from "@learncoreskills/number-sense-odd-even";
import {
  createMasterySignal as createNumberSenseOrdinalsMasterySignal,
  createSession as createNumberSenseOrdinalsSession,
} from "@learncoreskills/number-sense-ordinals";
import {
  createMasterySignal as createNumberSensePrimesFactorsMasterySignal,
  createSession as createNumberSensePrimesFactorsSession,
} from "@learncoreskills/number-sense-primes-factors";
import {
  createMasterySignal as createNumberSenseRomanNumeralsMasterySignal,
  createSession as createNumberSenseRomanNumeralsSession,
} from "@learncoreskills/number-sense-roman-numerals";
import {
  createMasterySignal as createNumberSenseSkipCountingMasterySignal,
  createSession as createNumberSenseSkipCountingSession,
} from "@learncoreskills/number-sense-skip-counting";
import {
  createMasterySignal as createNumberSenseSquaresMasterySignal,
  createSession as createNumberSenseSquaresSession,
} from "@learncoreskills/number-sense-squares";
import {
  createMasterySignal as createPlaceValueMultiplyDivideTenMasterySignal,
  createSession as createPlaceValueMultiplyDivideTenSession,
} from "@learncoreskills/place-value-multiply-divide-ten";
import {
  createMasterySignal as createPlaceValuePowersOfTenMasterySignal,
  createSession as createPlaceValuePowersOfTenSession,
} from "@learncoreskills/place-value-powers-of-ten";
import {
  createMasterySignal as createPlaceValueRoundingMasterySignal,
  createSession as createPlaceValueRoundingSession,
} from "@learncoreskills/place-value-rounding";
import {
  createMasterySignal as createPlaceValueUnderstandingMasterySignal,
  createSession as createPlaceValueUnderstandingSession,
} from "@learncoreskills/place-value-understanding";
import type { MasterySignal, Question } from "@learncoreskills/plugin-engine";
import { g1Exercises as g1ExerciseSources } from "@learncoreskills/syllabus-content-g1";
import { g2Exercises as g2ExerciseSources } from "@learncoreskills/syllabus-content-g2";
import { g3Exercises as g3ExerciseSources } from "@learncoreskills/syllabus-content-g3";
import { g4Exercises as g4ExerciseSources } from "@learncoreskills/syllabus-content-g4";
import { g5Exercises as g5ExerciseSources } from "@learncoreskills/syllabus-content-g5";

import {
  baselineCompareGroupsCompetency,
  baselineConcreteArithmeticCompetency,
  baselineCountingCompetency,
  baselineDayOrderCompetency,
  baselineDaysOfWeekCompetency,
  baselineDigitsCompetency,
  baselineDirectComparisonCompetency,
  baselinePositionCompetency,
  baselineShapesCompetency,
  baselineSubitizingCompetency,
  mentalAdditionCompetency,
  mentalDivisionCompetency,
  mentalMultiplicationCompetency,
  mentalSubtractionCompetency,
  numberSenseCountingRangeCompetency,
  numberSenseNegativeNumbersCompetency,
  numberSenseOddEvenCompetency,
  numberSenseOrdinalsCompetency,
  numberSensePrimesFactorsCompetency,
  numberSenseRomanNumeralsCompetency,
  numberSenseSkipCountingCompetency,
  numberSenseSquaresCompetency,
  placeValueMultiplyDivideTenCompetency,
  placeValuePowersOfTenCompetency,
  placeValueRoundingCompetency,
  placeValueUnderstandingCompetency,
} from "./curriculum.js";
import { mathPluginRegistry } from "./pluginRegistry.js";

export type Grade = "P" | 1 | 2 | 3 | 4 | 5;

/** One selectable answer for a "choice" question (017-baseline-mastery-tracking). */
export interface QuestionOption {
  id: string;
  label: string;
}

export type QuestionPresentation =
  | { kind: "equation"; equation: string }
  | { kind: "choice"; prompt: string; options: QuestionOption[] };

export interface NormalizedQuestion {
  raw: unknown;
  id: string;
  grade: Grade;
  presentation: QuestionPresentation;
  correctAnswer: number | string;
}

export interface NormalizedSession {
  grade: Grade;
  questions: NormalizedQuestion[];
}

/** Mirrors the framework's own ExerciseDefinition shape (apps/web's former exerciseRegistry.ts) —
 *  this subject aggregates its own exercises into this shape and hands them to the framework via
 *  the SubjectModule the framework loads at runtime (029-independent-deployment). */
export interface ExerciseDefinition {
  key: string;
  label: string;
  icon: string;
  pluginId: string;
  competency: Competency;
  competencies: Competency[];
  competencyLabels?: Record<string, string>;
  createSession: (grade: Grade, seed: number) => NormalizedSession;
  createMasterySignal: (
    raw: unknown,
    correct: boolean,
    timeMs: number,
    timestamp: number,
    endReason?: "correct" | "wrong-answer" | "timeout",
  ) => MasterySignal;
}

function normalizeSession<TQuestion extends Question>(
  pluginId: string,
  session: { grade: Grade; questions: TQuestion[] },
): NormalizedSession {
  const plugin = mathPluginRegistry.getPlugin(pluginId)!;
  return {
    grade: session.grade,
    questions: session.questions.map((q) => {
      const { presentation, correctAnswer } = plugin.toPresentation!(q);
      return {
        raw: q,
        id: q.id,
        grade: (q as unknown as { grade: Grade }).grade,
        presentation,
        correctAnswer,
      };
    }),
  };
}

const additionExercise: ExerciseDefinition = {
  key: "addition",
  label: "Addition",
  icon: "➕",
  pluginId: "mental-addition",
  competency: mentalAdditionCompetency,
  competencies: [mentalAdditionCompetency],
  createSession(grade, seed) {
    return normalizeSession("mental-addition", createAdditionSession(grade as 1 | 2 | 3 | 4 | 5, seed));
  },
  createMasterySignal: (raw, correct, timeMs, timestamp, endReason) =>
    createAdditionMasterySignal(
      raw as Parameters<typeof createAdditionMasterySignal>[0],
      correct,
      timeMs,
      timestamp,
      endReason,
    ),
};

const subtractionExercise: ExerciseDefinition = {
  key: "subtraction",
  label: "Subtraction",
  icon: "➖",
  pluginId: "mental-subtraction",
  competency: mentalSubtractionCompetency,
  competencies: [mentalSubtractionCompetency],
  createSession(grade, seed) {
    return normalizeSession(
      "mental-subtraction",
      createSubtractionSession(grade as 1 | 2 | 3 | 4 | 5, seed),
    );
  },
  createMasterySignal: (raw, correct, timeMs, timestamp, endReason) =>
    createSubtractionMasterySignal(
      raw as Parameters<typeof createSubtractionMasterySignal>[0],
      correct,
      timeMs,
      timestamp,
      endReason,
    ),
};

const multiplicationExercise: ExerciseDefinition = {
  key: "multiplication",
  label: "Multiplication",
  icon: "✖️",
  pluginId: "mental-multiplication",
  competency: mentalMultiplicationCompetency,
  competencies: [mentalMultiplicationCompetency],
  createSession(grade, seed) {
    return normalizeSession(
      "mental-multiplication",
      createMultiplicationSession(grade as 1 | 2 | 3 | 4 | 5, seed),
    );
  },
  createMasterySignal: (raw, correct, timeMs, timestamp, endReason) =>
    createMultiplicationMasterySignal(
      raw as Parameters<typeof createMultiplicationMasterySignal>[0],
      correct,
      timeMs,
      timestamp,
      endReason,
    ),
};

const divisionExercise: ExerciseDefinition = {
  key: "division",
  label: "Division",
  icon: "➗",
  pluginId: "mental-division",
  competency: mentalDivisionCompetency,
  competencies: [mentalDivisionCompetency],
  createSession(grade, seed) {
    return normalizeSession("mental-division", createDivisionSession(grade as 1 | 2 | 3 | 4 | 5, seed));
  },
  createMasterySignal: (raw, correct, timeMs, timestamp, endReason) =>
    createDivisionMasterySignal(
      raw as Parameters<typeof createDivisionMasterySignal>[0],
      correct,
      timeMs,
      timestamp,
      endReason,
    ),
};

const baselineCountingQuantitiesExercise: ExerciseDefinition = {
  key: "baseline-counting-quantities",
  label: "Counting & Quantities",
  icon: "🔢",
  pluginId: "baseline-counting-quantities",
  competency: baselineCountingCompetency,
  competencies: [
    baselineCountingCompetency,
    baselineSubitizingCompetency,
    baselineDigitsCompetency,
    baselineCompareGroupsCompetency,
  ],
  competencyLabels: {
    [baselineCountingCompetency.id]: "Counting to 20",
    [baselineSubitizingCompetency.id]: "Subitizing to 5",
    [baselineDigitsCompetency.id]: "Recognising digits",
    [baselineCompareGroupsCompetency.id]: "Comparing groups",
  },
  createSession(grade, seed) {
    return normalizeSession(
      "baseline-counting-quantities",
      createBaselineCountingQuantitiesSession(grade as 1, seed),
    );
  },
  createMasterySignal: (raw, correct, timeMs, timestamp) =>
    createBaselineCountingQuantitiesMasterySignal(
      raw as Parameters<typeof createBaselineCountingQuantitiesMasterySignal>[0],
      correct,
      timeMs,
      timestamp,
    ),
};

const baselineConcreteAdditionSubtractionExercise: ExerciseDefinition = {
  key: "baseline-concrete-addition-subtraction",
  label: "Concrete Addition & Subtraction",
  icon: "🍎",
  pluginId: "baseline-concrete-addition-subtraction",
  competency: baselineConcreteArithmeticCompetency,
  competencies: [baselineConcreteArithmeticCompetency],
  createSession(grade, seed) {
    return normalizeSession(
      "baseline-concrete-addition-subtraction",
      createBaselineConcreteArithmeticSession(grade as 1, seed),
    );
  },
  createMasterySignal: (raw, correct, timeMs, timestamp) =>
    createBaselineConcreteArithmeticMasterySignal(
      raw as Parameters<typeof createBaselineConcreteArithmeticMasterySignal>[0],
      correct,
      timeMs,
      timestamp,
    ),
};

const baselineDirectComparisonExercise: ExerciseDefinition = {
  key: "baseline-direct-comparison",
  label: "Direct Comparison",
  icon: "⚖️",
  pluginId: "baseline-direct-comparison",
  competency: baselineDirectComparisonCompetency,
  competencies: [baselineDirectComparisonCompetency],
  createSession(grade, seed) {
    return normalizeSession(
      "baseline-direct-comparison",
      createBaselineDirectComparisonSession(grade as 1, seed),
    );
  },
  createMasterySignal: (raw, correct, timeMs, timestamp) =>
    createBaselineDirectComparisonMasterySignal(
      raw as Parameters<typeof createBaselineDirectComparisonMasterySignal>[0],
      correct,
      timeMs,
      timestamp,
    ),
};

const baselineCalendarTimeBasicsExercise: ExerciseDefinition = {
  key: "baseline-calendar-time-basics",
  label: "Calendar & Time Basics",
  icon: "📅",
  pluginId: "baseline-calendar-time-basics",
  competency: baselineDayOrderCompetency,
  competencies: [baselineDayOrderCompetency, baselineDaysOfWeekCompetency],
  competencyLabels: {
    [baselineDayOrderCompetency.id]: "Order of the day",
    [baselineDaysOfWeekCompetency.id]: "Days of the week",
  },
  createSession(grade, seed) {
    return normalizeSession(
      "baseline-calendar-time-basics",
      createBaselineCalendarTimeBasicsSession(grade as 1, seed),
    );
  },
  createMasterySignal: (raw, correct, timeMs, timestamp) =>
    createBaselineCalendarTimeBasicsMasterySignal(
      raw as Parameters<typeof createBaselineCalendarTimeBasicsMasterySignal>[0],
      correct,
      timeMs,
      timestamp,
    ),
};

const baselineShapeRecognitionExercise: ExerciseDefinition = {
  key: "baseline-shape-recognition",
  label: "Shape Recognition",
  icon: "🔺",
  pluginId: "baseline-shape-recognition",
  competency: baselineShapesCompetency,
  competencies: [baselineShapesCompetency],
  createSession(grade, seed) {
    return normalizeSession(
      "baseline-shape-recognition",
      createBaselineShapeRecognitionSession(grade as 1, seed),
    );
  },
  createMasterySignal: (raw, correct, timeMs, timestamp) =>
    createBaselineShapeRecognitionMasterySignal(
      raw as Parameters<typeof createBaselineShapeRecognitionMasterySignal>[0],
      correct,
      timeMs,
      timestamp,
    ),
};

const baselinePositionalLanguageExercise: ExerciseDefinition = {
  key: "baseline-positional-language",
  label: "Positional Language",
  icon: "📍",
  pluginId: "baseline-positional-language",
  competency: baselinePositionCompetency,
  competencies: [baselinePositionCompetency],
  createSession(grade, seed) {
    return normalizeSession(
      "baseline-positional-language",
      createBaselinePositionalLanguageSession(grade as 1, seed),
    );
  },
  createMasterySignal: (raw, correct, timeMs, timestamp) =>
    createBaselinePositionalLanguageMasterySignal(
      raw as Parameters<typeof createBaselinePositionalLanguageMasterySignal>[0],
      correct,
      timeMs,
      timestamp,
    ),
};

const numberSenseCountingRangeExercise: ExerciseDefinition = {
  key: "number-sense-counting-range",
  label: "Counting & Number Range",
  icon: "🔢",
  pluginId: "number-sense-counting-range",
  competency: numberSenseCountingRangeCompetency,
  competencies: [numberSenseCountingRangeCompetency],
  createSession(grade, seed) {
    return normalizeSession(
      "number-sense-counting-range",
      createNumberSenseCountingRangeSession(grade as 1 | 2 | 3 | 4, seed),
    );
  },
  createMasterySignal: (raw, correct, timeMs, timestamp, endReason) =>
    createNumberSenseCountingRangeMasterySignal(
      raw as Parameters<typeof createNumberSenseCountingRangeMasterySignal>[0],
      correct,
      timeMs,
      timestamp,
      endReason,
    ),
};

const numberSenseSkipCountingExercise: ExerciseDefinition = {
  key: "number-sense-skip-counting",
  label: "Skip Counting",
  icon: "➡️",
  pluginId: "number-sense-skip-counting",
  competency: numberSenseSkipCountingCompetency,
  competencies: [numberSenseSkipCountingCompetency],
  createSession(grade, seed) {
    return normalizeSession(
      "number-sense-skip-counting",
      createNumberSenseSkipCountingSession(grade as 1 | 2 | 3 | 4 | 5, seed),
    );
  },
  createMasterySignal: (raw, correct, timeMs, timestamp, endReason) =>
    createNumberSenseSkipCountingMasterySignal(
      raw as Parameters<typeof createNumberSenseSkipCountingMasterySignal>[0],
      correct,
      timeMs,
      timestamp,
      endReason,
    ),
};

const numberSenseOddEvenExercise: ExerciseDefinition = {
  key: "number-sense-odd-even",
  label: "Odd & Even",
  icon: "🔀",
  pluginId: "number-sense-odd-even",
  competency: numberSenseOddEvenCompetency,
  competencies: [numberSenseOddEvenCompetency],
  createSession(grade, seed) {
    return normalizeSession(
      "number-sense-odd-even",
      createNumberSenseOddEvenSession(grade as 1 | 2 | 3 | 4 | 5, seed),
    );
  },
  createMasterySignal: (raw, correct, timeMs, timestamp, endReason) =>
    createNumberSenseOddEvenMasterySignal(
      raw as Parameters<typeof createNumberSenseOddEvenMasterySignal>[0],
      correct,
      timeMs,
      timestamp,
      endReason,
    ),
};

const numberSenseOrdinalsExercise: ExerciseDefinition = {
  key: "number-sense-ordinals",
  label: "Ordinal Numbers",
  icon: "🥇",
  pluginId: "number-sense-ordinals",
  competency: numberSenseOrdinalsCompetency,
  competencies: [numberSenseOrdinalsCompetency],
  createSession(grade, seed) {
    return normalizeSession(
      "number-sense-ordinals",
      createNumberSenseOrdinalsSession(grade as 1 | 2 | 3 | 4 | 5, seed),
    );
  },
  createMasterySignal: (raw, correct, timeMs, timestamp, endReason) =>
    createNumberSenseOrdinalsMasterySignal(
      raw as Parameters<typeof createNumberSenseOrdinalsMasterySignal>[0],
      correct,
      timeMs,
      timestamp,
      endReason,
    ),
};

const numberSenseNegativeNumbersExercise: ExerciseDefinition = {
  key: "number-sense-negative-numbers",
  label: "Negative Numbers",
  icon: "🌡️",
  pluginId: "number-sense-negative-numbers",
  competency: numberSenseNegativeNumbersCompetency,
  competencies: [numberSenseNegativeNumbersCompetency],
  createSession(grade, seed) {
    return normalizeSession(
      "number-sense-negative-numbers",
      createNumberSenseNegativeNumbersSession(grade as 1 | 2 | 3 | 4 | 5, seed),
    );
  },
  createMasterySignal: (raw, correct, timeMs, timestamp, endReason) =>
    createNumberSenseNegativeNumbersMasterySignal(
      raw as Parameters<typeof createNumberSenseNegativeNumbersMasterySignal>[0],
      correct,
      timeMs,
      timestamp,
      endReason,
    ),
};

const numberSensePrimesFactorsExercise: ExerciseDefinition = {
  key: "number-sense-primes-factors",
  label: "Primes & Factors",
  icon: "🧮",
  pluginId: "number-sense-primes-factors",
  competency: numberSensePrimesFactorsCompetency,
  competencies: [numberSensePrimesFactorsCompetency],
  createSession(grade, seed) {
    return normalizeSession(
      "number-sense-primes-factors",
      createNumberSensePrimesFactorsSession(grade as 1 | 2 | 3 | 4 | 5, seed),
    );
  },
  createMasterySignal: (raw, correct, timeMs, timestamp, endReason) =>
    createNumberSensePrimesFactorsMasterySignal(
      raw as Parameters<typeof createNumberSensePrimesFactorsMasterySignal>[0],
      correct,
      timeMs,
      timestamp,
      endReason,
    ),
};

const numberSenseSquaresExercise: ExerciseDefinition = {
  key: "number-sense-squares",
  label: "Square Numbers",
  icon: "⬜",
  pluginId: "number-sense-squares",
  competency: numberSenseSquaresCompetency,
  competencies: [numberSenseSquaresCompetency],
  createSession(grade, seed) {
    return normalizeSession(
      "number-sense-squares",
      createNumberSenseSquaresSession(grade as 1 | 2 | 3 | 4 | 5, seed),
    );
  },
  createMasterySignal: (raw, correct, timeMs, timestamp, endReason) =>
    createNumberSenseSquaresMasterySignal(
      raw as Parameters<typeof createNumberSenseSquaresMasterySignal>[0],
      correct,
      timeMs,
      timestamp,
      endReason,
    ),
};

const numberSenseRomanNumeralsExercise: ExerciseDefinition = {
  key: "number-sense-roman-numerals",
  label: "Roman Numerals",
  icon: "🏛️",
  pluginId: "number-sense-roman-numerals",
  competency: numberSenseRomanNumeralsCompetency,
  competencies: [numberSenseRomanNumeralsCompetency],
  createSession(grade, seed) {
    return normalizeSession(
      "number-sense-roman-numerals",
      createNumberSenseRomanNumeralsSession(grade as 1 | 2 | 3 | 4 | 5, seed),
    );
  },
  createMasterySignal: (raw, correct, timeMs, timestamp, endReason) =>
    createNumberSenseRomanNumeralsMasterySignal(
      raw as Parameters<typeof createNumberSenseRomanNumeralsMasterySignal>[0],
      correct,
      timeMs,
      timestamp,
      endReason,
    ),
};

const placeValueUnderstandingExercise: ExerciseDefinition = {
  key: "place-value-understanding",
  label: "Place Value Understanding",
  icon: "🔟",
  pluginId: "place-value-understanding",
  competency: placeValueUnderstandingCompetency,
  competencies: [placeValueUnderstandingCompetency],
  createSession(grade, seed) {
    return normalizeSession(
      "place-value-understanding",
      createPlaceValueUnderstandingSession(grade as 1 | 2 | 3 | 4 | 5, seed),
    );
  },
  createMasterySignal: (raw, correct, timeMs, timestamp, endReason) =>
    createPlaceValueUnderstandingMasterySignal(
      raw as Parameters<typeof createPlaceValueUnderstandingMasterySignal>[0],
      correct,
      timeMs,
      timestamp,
      endReason,
    ),
};

const placeValuePowersOfTenExercise: ExerciseDefinition = {
  key: "place-value-powers-of-ten",
  label: "Add/Subtract Powers of Ten",
  icon: "➕",
  pluginId: "place-value-powers-of-ten",
  competency: placeValuePowersOfTenCompetency,
  competencies: [placeValuePowersOfTenCompetency],
  createSession(grade, seed) {
    return normalizeSession(
      "place-value-powers-of-ten",
      createPlaceValuePowersOfTenSession(grade as 1 | 2 | 3 | 4 | 5, seed),
    );
  },
  createMasterySignal: (raw, correct, timeMs, timestamp, endReason) =>
    createPlaceValuePowersOfTenMasterySignal(
      raw as Parameters<typeof createPlaceValuePowersOfTenMasterySignal>[0],
      correct,
      timeMs,
      timestamp,
      endReason,
    ),
};

const placeValueRoundingExercise: ExerciseDefinition = {
  key: "place-value-rounding",
  label: "Rounding",
  icon: "🔵",
  pluginId: "place-value-rounding",
  competency: placeValueRoundingCompetency,
  competencies: [placeValueRoundingCompetency],
  createSession(grade, seed) {
    return normalizeSession(
      "place-value-rounding",
      createPlaceValueRoundingSession(grade as 1 | 2 | 3 | 4 | 5, seed),
    );
  },
  createMasterySignal: (raw, correct, timeMs, timestamp, endReason) =>
    createPlaceValueRoundingMasterySignal(
      raw as Parameters<typeof createPlaceValueRoundingMasterySignal>[0],
      correct,
      timeMs,
      timestamp,
      endReason,
    ),
};

const placeValueMultiplyDivideTenExercise: ExerciseDefinition = {
  key: "place-value-multiply-divide-ten",
  label: "Multiply/Divide by Powers of Ten",
  icon: "✖️",
  pluginId: "place-value-multiply-divide-ten",
  competency: placeValueMultiplyDivideTenCompetency,
  competencies: [placeValueMultiplyDivideTenCompetency],
  createSession(grade, seed) {
    return normalizeSession(
      "place-value-multiply-divide-ten",
      createPlaceValueMultiplyDivideTenSession(grade as 1 | 2 | 3 | 4 | 5, seed),
    );
  },
  createMasterySignal: (raw, correct, timeMs, timestamp, endReason) =>
    createPlaceValueMultiplyDivideTenMasterySignal(
      raw as Parameters<typeof createPlaceValueMultiplyDivideTenMasterySignal>[0],
      correct,
      timeMs,
      timestamp,
      endReason,
    ),
};

/**
 * 031-syllabus-activities-coverage, Sub-phase 3.G1: wraps each `syllabus-content-g1` exercise
 * source's raw `createSession` through the existing `normalizeSession` helper — the same step
 * every hand-built package's entry above already performs — and its `createMasterySignal` as-is
 * (each factory's signal already matches `MasterySignal`, just not typed identically across
 * per-template `TQuestion`s from this file's point of view).
 */
const g1Exercises: ExerciseDefinition[] = g1ExerciseSources.map((source) => ({
  key: source.key,
  label: source.label,
  icon: source.icon,
  pluginId: source.pluginId,
  competency: source.competency,
  competencies: source.competencies,
  createSession: (grade, seed) =>
    normalizeSession(
      source.pluginId,
      source.createSession(grade as unknown as number, seed) as unknown as {
        grade: Grade;
        questions: Question[];
      },
    ),
  createMasterySignal: (raw, correct, timeMs, timestamp, endReason) =>
    (source.createMasterySignal as (...args: unknown[]) => MasterySignal)(
      raw,
      correct,
      timeMs,
      timestamp,
      endReason,
    ),
}));

/**
 * 031-syllabus-activities-coverage, Sub-phase 3.G2: same wrapping as `g1Exercises` above, for
 * `syllabus-content-g2`'s exercise sources.
 */
const g2Exercises: ExerciseDefinition[] = g2ExerciseSources.map((source) => ({
  key: source.key,
  label: source.label,
  icon: source.icon,
  pluginId: source.pluginId,
  competency: source.competency,
  competencies: source.competencies,
  createSession: (grade, seed) =>
    normalizeSession(
      source.pluginId,
      source.createSession(grade as unknown as number, seed) as unknown as {
        grade: Grade;
        questions: Question[];
      },
    ),
  createMasterySignal: (raw, correct, timeMs, timestamp, endReason) =>
    (source.createMasterySignal as (...args: unknown[]) => MasterySignal)(
      raw,
      correct,
      timeMs,
      timestamp,
      endReason,
    ),
}));

/**
 * 031-syllabus-activities-coverage, Sub-phase 3.G3: same wrapping as `g1Exercises` above, for
 * `syllabus-content-g3`'s exercise sources.
 */
const g3Exercises: ExerciseDefinition[] = g3ExerciseSources.map((source) => ({
  key: source.key,
  label: source.label,
  icon: source.icon,
  pluginId: source.pluginId,
  competency: source.competency,
  competencies: source.competencies,
  createSession: (grade, seed) =>
    normalizeSession(
      source.pluginId,
      source.createSession(grade as unknown as number, seed) as unknown as {
        grade: Grade;
        questions: Question[];
      },
    ),
  createMasterySignal: (raw, correct, timeMs, timestamp, endReason) =>
    (source.createMasterySignal as (...args: unknown[]) => MasterySignal)(
      raw,
      correct,
      timeMs,
      timestamp,
      endReason,
    ),
}));

/**
 * 031-syllabus-activities-coverage, Sub-phase 3.G4: same wrapping as `g1Exercises` above, for
 * `syllabus-content-g4`'s exercise sources.
 */
const g4Exercises: ExerciseDefinition[] = g4ExerciseSources.map((source) => ({
  key: source.key,
  label: source.label,
  icon: source.icon,
  pluginId: source.pluginId,
  competency: source.competency,
  competencies: source.competencies,
  createSession: (grade, seed) =>
    normalizeSession(
      source.pluginId,
      source.createSession(grade as unknown as number, seed) as unknown as {
        grade: Grade;
        questions: Question[];
      },
    ),
  createMasterySignal: (raw, correct, timeMs, timestamp, endReason) =>
    (source.createMasterySignal as (...args: unknown[]) => MasterySignal)(
      raw,
      correct,
      timeMs,
      timestamp,
      endReason,
    ),
}));

/**
 * 031-syllabus-activities-coverage, Sub-phase 3.G5: same wrapping as `g1Exercises` above, for
 * `syllabus-content-g5`'s exercise sources.
 */
const g5Exercises: ExerciseDefinition[] = g5ExerciseSources.map((source) => ({
  key: source.key,
  label: source.label,
  icon: source.icon,
  pluginId: source.pluginId,
  competency: source.competency,
  competencies: source.competencies,
  createSession: (grade, seed) =>
    normalizeSession(
      source.pluginId,
      source.createSession(grade as unknown as number, seed) as unknown as {
        grade: Grade;
        questions: Question[];
      },
    ),
  createMasterySignal: (raw, correct, timeMs, timestamp, endReason) =>
    (source.createMasterySignal as (...args: unknown[]) => MasterySignal)(
      raw,
      correct,
      timeMs,
      timestamp,
      endReason,
    ),
}));

/** All exercises this subject offers, in the framework's expected display/allocation order — read
 *  by the framework's exerciseRegistry.ts once this subject's module is loaded. */
export const mathExercises: ExerciseDefinition[] = [
  additionExercise,
  subtractionExercise,
  multiplicationExercise,
  divisionExercise,
  baselineCountingQuantitiesExercise,
  baselineConcreteAdditionSubtractionExercise,
  baselineDirectComparisonExercise,
  baselineCalendarTimeBasicsExercise,
  baselineShapeRecognitionExercise,
  baselinePositionalLanguageExercise,
  numberSenseCountingRangeExercise,
  numberSenseSkipCountingExercise,
  numberSenseOddEvenExercise,
  numberSenseOrdinalsExercise,
  numberSenseNegativeNumbersExercise,
  numberSensePrimesFactorsExercise,
  numberSenseSquaresExercise,
  numberSenseRomanNumeralsExercise,
  placeValueUnderstandingExercise,
  placeValuePowersOfTenExercise,
  placeValueRoundingExercise,
  placeValueMultiplyDivideTenExercise,
  // 031-syllabus-activities-coverage, Sub-phase 3.G1 (append only, per FR-008).
  ...g1Exercises,
  // 031-syllabus-activities-coverage, Sub-phase 3.G2 (append only, same rule).
  ...g2Exercises,
  // 031-syllabus-activities-coverage, Sub-phase 3.G3 (append only, same rule).
  ...g3Exercises,
  // 031-syllabus-activities-coverage, Sub-phase 3.G4 (append only, same rule).
  ...g4Exercises,
  // 031-syllabus-activities-coverage, Sub-phase 3.G5 (append only, same rule).
  ...g5Exercises,
];
