import { createRng, randInt } from "./rng.js";
import type { MultiplicationQuestion, Grade } from "./types.js";

function isValidGrade(grade: number): grade is Grade {
  return Number.isInteger(grade) && grade >= 1 && grade <= 5;
}

/** Grades 1-4: both factors drawn independently from the same [0, max] range. */
function generateSymmetricGrade(
  rng: () => number,
  max: number,
): { factorA: number; factorB: number } {
  const factorA = randInt(rng, 0, max);
  const factorB = randInt(rng, 0, max);
  return { factorA, factorB };
}

/**
 * Grade 5: factorA is always the two-digit factor (11-20), factorB is always the single-digit
 * factor (0-9) — asymmetric roles per data-model.md's Grade Rules. Result may be up to three
 * digits (max 20*9=180), per the spec's Clarifications session.
 */
function generateGrade5(rng: () => number): { factorA: number; factorB: number } {
  const factorA = randInt(rng, 11, 20);
  const factorB = randInt(rng, 0, 9);
  return { factorA, factorB };
}

/**
 * Deterministic: same (grade, seed) always returns a deep-equal MultiplicationQuestion. Constructs
 * factors per each grade's range directly (never generates-then-filters). Throws if grade is not an
 * integer in 1..5.
 */
export function generateMultiplicationQuestion(grade: number, seed: number): MultiplicationQuestion {
  if (!isValidGrade(grade)) {
    throw new Error(`invalid grade: ${grade} (must be an integer in 1..5)`);
  }

  const rng = createRng(seed);
  const { factorA, factorB } =
    grade === 1
      ? generateSymmetricGrade(rng, 2)
      : grade === 2
        ? generateSymmetricGrade(rng, 5)
        : grade === 3
          ? generateSymmetricGrade(rng, 10)
          : grade === 4
            ? generateSymmetricGrade(rng, 12)
            : generateGrade5(rng);

  return {
    id: `mental-multiplication-${grade}-${seed}`,
    grade,
    factorA,
    factorB,
    correctProduct: factorA * factorB,
  };
}
