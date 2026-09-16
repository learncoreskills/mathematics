import { createRng, randInt } from "./rng.js";
import type { SubtractionQuestion, Grade } from "./types.js";

function isValidGrade(grade: number): grade is Grade {
  return Number.isInteger(grade) && grade >= 1 && grade <= 5;
}

/**
 * Reuses 002-mental-addition-exercise's Grade 1-5 operand construction verbatim, relabeled
 * (operandA -> correctDifference, operandB -> subtrahend) per research.md #6: subtraction facts
 * are the exact inverse of addition facts (minuend = subtrahend + correctDifference).
 */

/** Grade 1: single-digit - single-digit, no borrowing. Minuend is always <= 9 by construction. */
function generateGrade1(rng: () => number): { correctDifference: number; subtrahend: number } {
  const correctDifference = randInt(rng, 0, 9);
  const subtrahend = randInt(rng, 0, 9 - correctDifference);
  return { correctDifference, subtrahend };
}

/** Grade 2: single-digit - single-digit, with borrowing. Minuend is always >= 10 by construction. */
function generateGrade2(rng: () => number): { correctDifference: number; subtrahend: number } {
  const correctDifference = randInt(rng, 1, 9);
  const subtrahend = randInt(rng, Math.max(1, 10 - correctDifference), 9);
  return { correctDifference, subtrahend };
}

/** Grade 3: two-digit - one-digit, no borrowing. Ones digit of correctDifference + subtrahend is always <= 9. */
function generateGrade3(rng: () => number): { correctDifference: number; subtrahend: number } {
  const subtrahend = randInt(rng, 0, 9);
  const onesDiff = randInt(rng, 0, 9 - subtrahend);
  const tensDiff = randInt(rng, 1, 9);
  return { correctDifference: tensDiff * 10 + onesDiff, subtrahend };
}

/** Forced-borrow ones digits: onesDiff + onesSubtrahend is always >= 10 by construction. */
function generateBorrowingOnesDigits(rng: () => number): { onesDiff: number; onesSubtrahend: number } {
  const onesSubtrahend = randInt(rng, 1, 9);
  const onesDiff = randInt(rng, Math.max(0, 10 - onesSubtrahend), 9);
  return { onesDiff, onesSubtrahend };
}

/** Grade 4: two-digit - two-digit, with borrowing (ones place always borrows). */
function generateGrade4(rng: () => number): { correctDifference: number; subtrahend: number } {
  const { onesDiff, onesSubtrahend } = generateBorrowingOnesDigits(rng);
  const tensDiff = randInt(rng, 1, 9);
  const tensSubtrahend = randInt(rng, 1, 9);
  return {
    correctDifference: tensDiff * 10 + onesDiff,
    subtrahend: tensSubtrahend * 10 + onesSubtrahend,
  };
}

/** Grade 5: three-digit - two/three-digit, with borrowing (ones place always borrows). */
function generateGrade5(rng: () => number): { correctDifference: number; subtrahend: number } {
  const { onesDiff, onesSubtrahend } = generateBorrowingOnesDigits(rng);
  const tensDiff = randInt(rng, 0, 9);
  const hundredsDiff = randInt(rng, 1, 9);
  const correctDifference = hundredsDiff * 100 + tensDiff * 10 + onesDiff;

  const threeDigitSubtrahend = rng() < 0.5;
  const tensSubtrahend = randInt(rng, threeDigitSubtrahend ? 0 : 1, 9);
  const hundredsSubtrahend = threeDigitSubtrahend ? randInt(rng, 1, 9) : 0;
  const subtrahend = hundredsSubtrahend * 100 + tensSubtrahend * 10 + onesSubtrahend;

  return { correctDifference, subtrahend };
}

/**
 * Deterministic: same (grade, seed) always returns a deep-equal SubtractionQuestion. Constructs
 * subtrahend/correctDifference per each grade's digit-count/borrowing rule directly (reusing
 * addition's proven construction, relabeled), never generates-then-filters. Throws if grade is not
 * an integer in 1..5.
 */
export function generateSubtractionQuestion(grade: number, seed: number): SubtractionQuestion {
  if (!isValidGrade(grade)) {
    throw new Error(`invalid grade: ${grade} (must be an integer in 1..5)`);
  }

  const rng = createRng(seed);
  const { correctDifference, subtrahend } =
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
    id: `mental-subtraction-${grade}-${seed}`,
    grade,
    minuend: subtrahend + correctDifference,
    subtrahend,
    correctDifference,
  };
}
