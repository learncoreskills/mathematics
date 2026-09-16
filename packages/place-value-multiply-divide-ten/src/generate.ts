import { createRng, randInt } from "./rng.js";
import type { Grade, MultiplyDivideTenQuestion } from "./types.js";

function isValidGrade(grade: number): grade is Grade {
  return Number.isInteger(grade) && grade >= 1 && grade <= 5;
}

interface QuestionParts {
  operator: "×" | "÷";
  equation: string;
  correctAnswer: number;
}

/**
 * Builds a 1-decimal-place display string directly from integer digits — never via float
 * division/multiplication — so it can never show a floating-point artifact (e.g.
 * "12.299999999999999"). `tenths` is a scaled integer representing a value of tenths/10, e.g.
 * tenths=123 represents the displayed number "12.3".
 */
function formatTenths(tenths: number): string {
  const whole = Math.floor(tenths / 10);
  const frac = tenths % 10;
  return `${whole}.${frac}`;
}

/** Grade 1: multiply a whole number N in [1, 999] by 10. */
function generateGrade1(rng: () => number): QuestionParts {
  const n = randInt(rng, 1, 999);
  return { operator: "×", equation: `${n} × 10`, correctAnswer: n * 10 };
}

/** Grade 2: multiply a whole number N in [1, 999] by 100. */
function generateGrade2(rng: () => number): QuestionParts {
  const n = randInt(rng, 1, 999);
  return { operator: "×", equation: `${n} × 100`, correctAnswer: n * 100 };
}

/** Grade 3: multiply a whole number N in [1, 999] by 1000. */
function generateGrade3(rng: () => number): QuestionParts {
  const n = randInt(rng, 1, 999);
  return { operator: "×", equation: `${n} × 1000`, correctAnswer: n * 1000 };
}

/**
 * Grade 4: divide by 10 or 100 (50/50), always evenly. The divisor is picked first, then a
 * multiplier M in [1, 999] is picked and the dividend is constructed as M * D, guaranteeing
 * dividend / D === M exactly (never generates-then-checks for evenness).
 */
function generateGrade4(rng: () => number): QuestionParts {
  const divisor = rng() < 0.5 ? 10 : 100;
  const m = randInt(rng, 1, 999);
  const dividend = m * divisor;
  return { operator: "÷", equation: `${dividend} ÷ ${divisor}`, correctAnswer: m };
}

/** Grade 5, sub-kind (a): divide a whole number by 1000 evenly. */
function generateGrade5DivideByThousand(rng: () => number): QuestionParts {
  const m = randInt(rng, 1, 999);
  const dividend = m * 1000;
  return { operator: "÷", equation: `${dividend} ÷ 1000`, correctAnswer: m };
}

/** Grade 5, sub-kind (b): multiply a one-decimal-place number by 10. */
function generateGrade5DecimalTimesTen(rng: () => number): QuestionParts {
  const tenths = randInt(rng, 1, 999);
  return { operator: "×", equation: `${formatTenths(tenths)} × 10`, correctAnswer: tenths };
}

/** Grade 5, sub-kind (c): multiply a one-decimal-place number by 100. */
function generateGrade5DecimalTimesHundred(rng: () => number): QuestionParts {
  const tenths = randInt(rng, 1, 999);
  return { operator: "×", equation: `${formatTenths(tenths)} × 100`, correctAnswer: tenths * 10 };
}

/** Grade 5, sub-kind (d): divide a whole multiple of 10 by 10 — mirrors grade 4's ÷10 case. */
function generateGrade5DivideByTen(rng: () => number): QuestionParts {
  const m = randInt(rng, 1, 999);
  const dividend = m * 10;
  return { operator: "÷", equation: `${dividend} ÷ 10`, correctAnswer: m };
}

const GRADE_5_SUB_KINDS = [
  generateGrade5DivideByThousand,
  generateGrade5DecimalTimesTen,
  generateGrade5DecimalTimesHundred,
  generateGrade5DivideByTen,
] as const;

/** Grade 5: mixed bag — one of four sub-kinds picked uniformly at random per question. */
function generateGrade5(rng: () => number): QuestionParts {
  // randInt's range is [0, length - 1], so this index is always in bounds.
  const subKind = GRADE_5_SUB_KINDS[randInt(rng, 0, GRADE_5_SUB_KINDS.length - 1)]!;
  return subKind(rng);
}

/**
 * Deterministic: same (grade, seed) always returns a deep-equal MultiplyDivideTenQuestion.
 * Constructs the equation/answer directly per each grade's rule (evenly-divisible constructions
 * for division, integer-digit construction for any decimal display) — never generates-then-
 * filters and never relies on float division/multiplication for display. Throws if grade is not
 * an integer in 1..5.
 */
export function generateMultiplyDivideTenQuestion(grade: number, seed: number): MultiplyDivideTenQuestion {
  if (!isValidGrade(grade)) {
    throw new Error(`invalid grade: ${grade} (must be an integer in 1..5)`);
  }

  const rng = createRng(seed);
  const { operator, equation, correctAnswer } =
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
    id: `place-value-multiply-divide-ten-${grade}-${seed}`,
    grade,
    operator,
    equation,
    correctAnswer,
  };
}
