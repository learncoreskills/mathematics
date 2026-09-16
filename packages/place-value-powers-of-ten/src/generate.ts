import { createRng, randInt } from "./rng.js";
import type { Grade, PowersOfTenQuestion } from "./types.js";

function isValidGrade(grade: number): grade is Grade {
  return Number.isInteger(grade) && grade >= 1 && grade <= 5;
}

const MAGNITUDES = [1, 10, 100, 1000] as const;

/** Grade 1: magnitude 1, N in [1, 99]. */
function generateGrade1(rng: () => number): { operand: number; magnitude: number } {
  return { operand: randInt(rng, 1, 99), magnitude: 1 };
}

/** Grade 2: magnitude 10, N in [10, 999]. */
function generateGrade2(rng: () => number): { operand: number; magnitude: number } {
  return { operand: randInt(rng, 10, 999), magnitude: 10 };
}

/** Grade 3: magnitude 100, N in [100, 9999]. */
function generateGrade3(rng: () => number): { operand: number; magnitude: number } {
  return { operand: randInt(rng, 100, 9999), magnitude: 100 };
}

/** Grade 4: magnitude 1000, N in [1000, 99999]. */
function generateGrade4(rng: () => number): { operand: number; magnitude: number } {
  return { operand: randInt(rng, 1000, 99999), magnitude: 1000 };
}

/**
 * Grade 5: magnitude sampled first (uniformly one of 1/10/100/1000), then N in
 * [magnitude, 999999] — guarantees N >= magnitude so subtraction never goes negative.
 */
function generateGrade5(rng: () => number): { operand: number; magnitude: number } {
  const magnitude = MAGNITUDES[randInt(rng, 0, MAGNITUDES.length - 1)]!;
  const operand = randInt(rng, magnitude, 999999);
  return { operand, magnitude };
}

/**
 * Deterministic: same (grade, seed) always returns a deep-equal PowersOfTenQuestion. Picks N per
 * the grade's range (always >= magnitude so subtraction never goes negative), then picks the
 * operator uniformly at random. Throws if grade is not an integer in 1..5.
 */
export function generatePowersOfTenQuestion(grade: number, seed: number): PowersOfTenQuestion {
  if (!isValidGrade(grade)) {
    throw new Error(`invalid grade: ${grade} (must be an integer in 1..5)`);
  }

  const rng = createRng(seed);
  const { operand, magnitude } =
    grade === 1
      ? generateGrade1(rng)
      : grade === 2
        ? generateGrade2(rng)
        : grade === 3
          ? generateGrade3(rng)
          : grade === 4
            ? generateGrade4(rng)
            : generateGrade5(rng);

  const operator: "+" | "-" = rng() < 0.5 ? "+" : "-";
  const correctAnswer = operator === "+" ? operand + magnitude : operand - magnitude;

  return {
    id: `place-value-powers-of-ten-${grade}-${seed}`,
    grade,
    operand,
    magnitude,
    operator,
    equation: `${operand} ${operator} ${magnitude}`,
    correctAnswer,
  };
}
