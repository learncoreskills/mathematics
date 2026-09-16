import { createRng, randInt } from "./rng.js";
import type { AdditionQuestion, Grade } from "./types.js";

function isValidGrade(grade: number): grade is Grade {
  return Number.isInteger(grade) && grade >= 1 && grade <= 5;
}

/** Grade 1: single-digit + single-digit, no carrying. Sum is always <= 9 by construction. */
function generateGrade1(rng: () => number): { operandA: number; operandB: number } {
  const operandA = randInt(rng, 0, 9);
  const operandB = randInt(rng, 0, 9 - operandA);
  return { operandA, operandB };
}

/** Grade 2: single-digit + single-digit, with carrying. Sum is always >= 10 by construction. */
function generateGrade2(rng: () => number): { operandA: number; operandB: number } {
  const operandA = randInt(rng, 1, 9);
  const operandB = randInt(rng, Math.max(1, 10 - operandA), 9);
  return { operandA, operandB };
}

/** Grade 3: two-digit + one-digit, no carrying. Ones digit of operandA + operandB is always <= 9. */
function generateGrade3(rng: () => number): { operandA: number; operandB: number } {
  const operandB = randInt(rng, 0, 9);
  const onesA = randInt(rng, 0, 9 - operandB);
  const tensA = randInt(rng, 1, 9);
  return { operandA: tensA * 10 + onesA, operandB };
}

/** Forced-carry ones digits: onesA + onesB is always >= 10 by construction. */
function generateCarryingOnesDigits(rng: () => number): { onesA: number; onesB: number } {
  const onesB = randInt(rng, 1, 9);
  const onesA = randInt(rng, Math.max(0, 10 - onesB), 9);
  return { onesA, onesB };
}

/** Grade 4: two-digit + two-digit, with carrying (ones place always carries). */
function generateGrade4(rng: () => number): { operandA: number; operandB: number } {
  const { onesA, onesB } = generateCarryingOnesDigits(rng);
  const tensA = randInt(rng, 1, 9);
  const tensB = randInt(rng, 1, 9);
  return { operandA: tensA * 10 + onesA, operandB: tensB * 10 + onesB };
}

/** Grade 5: three-digit + two/three-digit, with carrying (ones place always carries). */
function generateGrade5(rng: () => number): { operandA: number; operandB: number } {
  const { onesA, onesB } = generateCarryingOnesDigits(rng);
  const tensA = randInt(rng, 0, 9);
  const hundredsA = randInt(rng, 1, 9);
  const operandA = hundredsA * 100 + tensA * 10 + onesA;

  const threeDigitB = rng() < 0.5;
  const tensB = randInt(rng, threeDigitB ? 0 : 1, 9);
  const hundredsB = threeDigitB ? randInt(rng, 1, 9) : 0;
  const operandB = hundredsB * 100 + tensB * 10 + onesB;

  return { operandA, operandB };
}

/**
 * Deterministic: same (grade, seed) always returns a deep-equal AdditionQuestion. Constructs
 * operands per each grade's digit-count/carrying rule directly, never generates-then-filters.
 * Throws if grade is not an integer in 1..5.
 */
export function generateAdditionQuestion(grade: number, seed: number): AdditionQuestion {
  if (!isValidGrade(grade)) {
    throw new Error(`invalid grade: ${grade} (must be an integer in 1..5)`);
  }

  const rng = createRng(seed);
  const { operandA, operandB } =
    grade === 1
      ? generateGrade1(rng)
      : grade === 2
        ? generateGrade2(rng)
        : grade === 3
          ? generateGrade3(rng)
          : grade === 4
            ? generateGrade4(rng)
            : generateGrade5(rng);

  return {
    id: `mental-addition-${grade}-${seed}`,
    grade,
    operandA,
    operandB,
    correctSum: operandA + operandB,
  };
}
