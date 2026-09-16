import { createRng, randInt } from "./rng.js";
import type { Grade, SkipCountingQuestion } from "./types.js";

function isValidGrade(grade: number): grade is Grade {
  return Number.isInteger(grade) && grade >= 1 && grade <= 5;
}

interface StepConfig {
  step: number;
  maxRange: number;
}

/** Grade 1: step 2, max range 20. */
function generateGrade1Config(): StepConfig {
  return { step: 2, maxRange: 20 };
}

/** Grade 2: step 2, max range 50. */
function generateGrade2Config(): StepConfig {
  return { step: 2, maxRange: 50 };
}

/** Grade 3: step 5, max range 100. */
function generateGrade3Config(): StepConfig {
  return { step: 5, maxRange: 100 };
}

/** Grade 4: step 10, max range 200. */
function generateGrade4Config(): StepConfig {
  return { step: 10, maxRange: 200 };
}

/** Grade 5: step randomly one of [2, 5, 10, 25, 50] per question, max range 500. */
function generateGrade5Config(rng: () => number): StepConfig {
  const steps = [2, 5, 10, 25, 50];
  const step = steps[randInt(rng, 0, steps.length - 1)]!;
  return { step, maxRange: 500 };
}

/**
 * Deterministic: same (grade, seed) always returns a deep-equal SkipCountingQuestion. Picks a
 * random starting multiple of `step` within [0, maxRange - step*4] so there's room for 4 terms
 * without exceeding maxRange, then builds a 3-term sequence plus the 4th term as the answer.
 * Throws if grade is not an integer in 1..5.
 */
export function generateSkipCountingQuestion(grade: number, seed: number): SkipCountingQuestion {
  if (!isValidGrade(grade)) {
    throw new Error(`invalid grade: ${grade} (must be an integer in 1..5)`);
  }

  const rng = createRng(seed);
  const { step, maxRange } =
    grade === 1
      ? generateGrade1Config()
      : grade === 2
        ? generateGrade2Config()
        : grade === 3
          ? generateGrade3Config()
          : grade === 4
            ? generateGrade4Config()
            : generateGrade5Config(rng);

  const maxStartMultiple = (maxRange - step * 4) / step;
  const startMultiple = randInt(rng, 0, maxStartMultiple);
  const start = startMultiple * step;

  const a = start;
  const b = start + step;
  const c = start + step * 2;
  const correctAnswer = start + step * 3;

  return {
    id: `number-sense-skip-counting-${grade}-${seed}`,
    grade,
    step,
    sequence: [a, b, c],
    prompt: `${a}, ${b}, ${c}, ?`,
    correctAnswer,
  };
}
