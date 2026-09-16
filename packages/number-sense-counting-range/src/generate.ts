import { createRng, randInt } from "./rng.js";
import type { CountingRangeQuestion, Grade } from "./types.js";

function isValidGrade(grade: number): grade is Grade {
  return Number.isInteger(grade) && grade >= 1 && grade <= 4;
}

/** Per-grade maximum number in the counting range (data-model.md). */
const MAX_BY_GRADE: Record<Grade, number> = {
  1: 100,
  2: 1_000,
  3: 10_000,
  4: 1_000_000,
};

function generateNext(grade: Grade, seed: number, max: number, rng: () => number): CountingRangeQuestion {
  const n = randInt(rng, 0, max - 1);
  return {
    id: `number-sense-counting-range-${grade}-${seed}`,
    grade,
    kind: "next",
    prompt: `What number comes right after ${n}?`,
    numericAnswer: n + 1,
  };
}

function generatePrevious(
  grade: Grade,
  seed: number,
  max: number,
  rng: () => number,
): CountingRangeQuestion {
  const n = randInt(rng, 1, max);
  return {
    id: `number-sense-counting-range-${grade}-${seed}`,
    grade,
    kind: "previous",
    prompt: `What number comes right before ${n}?`,
    numericAnswer: n - 1,
  };
}

function generateCompare(
  grade: Grade,
  seed: number,
  max: number,
  rng: () => number,
): CountingRangeQuestion {
  const a = randInt(rng, 0, max);
  let b = randInt(rng, 0, max);
  while (b === a) {
    b = randInt(rng, 0, max);
  }
  const correctOptionId = a > b ? "a" : "b";
  return {
    id: `number-sense-counting-range-${grade}-${seed}`,
    grade,
    kind: "compare",
    prompt: "Which number is bigger?",
    options: [
      { id: "a", label: String(a) },
      { id: "b", label: String(b) },
    ],
    correctOptionId,
  };
}

/**
 * Deterministic: same (grade, seed) always returns a deep-equal CountingRangeQuestion. The first
 * RNG draw picks which of the three kinds ("next" | "previous" | "compare") this question is; the
 * rest of the draws generate that kind's content. Throws if grade is not an integer in 1..4
 * (gradeCount: 4).
 */
export function generateCountingRangeQuestion(grade: number, seed: number): CountingRangeQuestion {
  if (!isValidGrade(grade)) {
    throw new Error(`invalid grade: ${grade} (must be an integer in 1..4)`);
  }

  const max = MAX_BY_GRADE[grade];
  const rng = createRng(seed);
  const kindIndex = randInt(rng, 0, 2);
  switch (kindIndex) {
    case 0:
      return generateNext(grade, seed, max, rng);
    case 1:
      return generatePrevious(grade, seed, max, rng);
    default:
      return generateCompare(grade, seed, max, rng);
  }
}
