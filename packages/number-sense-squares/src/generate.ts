import { createRng, randInt } from "./rng.js";
import type { Grade, QuestionOption, SquaresQuestion } from "./types.js";

function isValidGrade(grade: unknown): grade is Grade {
  return typeof grade === "number" && Number.isInteger(grade) && grade >= 1 && grade <= 5;
}

const RECOGNIZE_OPTIONS: QuestionOption[] = [
  { id: "yes", label: "Yes" },
  { id: "no", label: "No" },
];

interface RecognizeRange {
  baseMin: number;
  baseMax: number;
  numberMin: number;
  numberMax: number;
}

const RECOGNIZE_RANGES: Record<1 | 2 | 3, RecognizeRange> = {
  1: { baseMin: 1, baseMax: 5, numberMin: 1, numberMax: 25 },
  2: { baseMin: 1, baseMax: 8, numberMin: 1, numberMax: 64 },
  3: { baseMin: 1, baseMax: 12, numberMin: 1, numberMax: 144 },
};

const RECALL_RANGES: Record<4 | 5, { baseMin: number; baseMax: number }> = {
  4: { baseMin: 1, baseMax: 8 },
  5: { baseMin: 1, baseMax: 12 },
};

function isPerfectSquare(n: number): boolean {
  return Number.isInteger(Math.sqrt(n));
}

function generateRecognize(grade: 1 | 2 | 3, seed: number, rng: () => number): SquaresQuestion {
  const { baseMin, baseMax, numberMin, numberMax } = RECOGNIZE_RANGES[grade];
  const forceSquare = rng() < 0.5;
  const n = forceSquare
    ? (() => {
        const base = randInt(rng, baseMin, baseMax);
        return base * base;
      })()
    : randInt(rng, numberMin, numberMax);

  const correctOptionId = isPerfectSquare(n) ? "yes" : "no";

  return {
    id: `number-sense-squares-${grade}-${seed}`,
    grade,
    kind: "recognize",
    prompt: `Is ${n} a square number?`,
    options: RECOGNIZE_OPTIONS,
    correctOptionId,
  };
}

function generateRecall(grade: 4 | 5, seed: number, rng: () => number): SquaresQuestion {
  const { baseMin, baseMax } = RECALL_RANGES[grade];
  const n = randInt(rng, baseMin, baseMax);

  return {
    id: `number-sense-squares-${grade}-${seed}`,
    grade,
    kind: "recall",
    prompt: `What is ${n} squared?`,
    numericAnswer: n * n,
  };
}

/**
 * Deterministic: same (grade, seed) always returns a deep-equal SquaresQuestion. Grades 1-3 ask
 * to recognize whether a number is a perfect square; grades 4-5 ask to recall n squared. Throws
 * if grade is not an integer in 1..5.
 */
export function generateSquaresQuestion(grade: unknown, seed: number): SquaresQuestion {
  if (!isValidGrade(grade)) {
    throw new Error(`invalid grade: ${grade} (must be an integer in 1..5)`);
  }

  const rng = createRng(seed);

  switch (grade) {
    case 1:
    case 2:
    case 3:
      return generateRecognize(grade, seed, rng);
    case 4:
    case 5:
      return generateRecall(grade, seed, rng);
  }
}
