import { createRng, randInt } from "./rng.js";
import type { DivisionQuestion, Grade } from "./types.js";

function isValidGrade(grade: number): grade is Grade {
  return Number.isInteger(grade) && grade >= 1 && grade <= 5;
}

/**
 * Grades 1-4: divisor drawn from [1, max] (excludes 0, per FR-003), quotient drawn from [0, max]
 * (0 included, per the spec's Clarifications session) — dividend constructed as their product so
 * the result is always exact, by construction, never by post hoc filtering (research.md #3).
 */
function generateSymmetricGrade(
  rng: () => number,
  max: number,
): { divisor: number; correctQuotient: number } {
  const divisor = randInt(rng, 1, max);
  const correctQuotient = randInt(rng, 0, max);
  return { divisor, correctQuotient };
}

/**
 * Grade 5: divisor is always the single-digit role (1-9, matching multiplication's single-digit
 * factor, excluding 0), correctQuotient is always the two-digit role (11-20, matching
 * multiplication's two-digit factor) — asymmetric roles pinned per research.md #4.
 */
function generateGrade5(rng: () => number): { divisor: number; correctQuotient: number } {
  const divisor = randInt(rng, 1, 9);
  const correctQuotient = randInt(rng, 11, 20);
  return { divisor, correctQuotient };
}

/**
 * Deterministic: same (grade, seed) always returns a deep-equal DivisionQuestion. Constructs
 * divisor/quotient per each grade's range directly, so dividend = divisor * correctQuotient
 * exactly and divisor is never 0 — never generates-then-filters. Throws if grade is not an integer
 * in 1..5.
 */
export function generateDivisionQuestion(grade: number, seed: number): DivisionQuestion {
  if (!isValidGrade(grade)) {
    throw new Error(`invalid grade: ${grade} (must be an integer in 1..5)`);
  }

  const rng = createRng(seed);
  const { divisor, correctQuotient } =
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
    id: `mental-division-${grade}-${seed}`,
    grade,
    dividend: divisor * correctQuotient,
    divisor,
    correctQuotient,
  };
}
