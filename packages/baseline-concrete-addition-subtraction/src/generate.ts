import { createRng, randInt } from "./rng.js";
import type { ConcreteArithmeticQuestion, Grade } from "./types.js";

const OBJECT_EMOJI = ["🍎", "⭐", "🔵", "🚗", "🐳"];

function isValidGrade(grade: unknown): grade is Grade {
  return grade === "P" || grade === 1;
}

function generateAddition(grade: Grade, seed: number, rng: () => number): ConcreteArithmeticQuestion {
  const leftCount = randInt(rng, 1, 5);
  const rightCount = randInt(rng, 1, 5);
  return {
    id: `baseline-concrete-addition-subtraction-add-${grade}-${seed}`,
    grade,
    operator: "+",
    leftCount,
    rightCount,
    emoji: OBJECT_EMOJI[randInt(rng, 0, OBJECT_EMOJI.length - 1)]!,
    correctAnswer: leftCount + rightCount,
  };
}

/** Subtraction always keeps `rightCount <= leftCount` — concrete objects can't go negative. */
function generateSubtraction(
  grade: Grade,
  seed: number,
  rng: () => number,
): ConcreteArithmeticQuestion {
  const leftCount = randInt(rng, 2, 10);
  const rightCount = randInt(rng, 1, leftCount - 1);
  return {
    id: `baseline-concrete-addition-subtraction-sub-${grade}-${seed}`,
    grade,
    operator: "-",
    leftCount,
    rightCount,
    emoji: OBJECT_EMOJI[randInt(rng, 0, OBJECT_EMOJI.length - 1)]!,
    correctAnswer: leftCount - rightCount,
  };
}

/**
 * Deterministic: same (grade, seed) always returns a deep-equal ConcreteArithmeticQuestion. The
 * first RNG draw picks addition or subtraction; the rest generate that operation's operands.
 * Throws if grade is not exactly 1 (this competency's only difficulty level, gradeCount: 1).
 */
export function generateConcreteArithmeticQuestion(
  grade: unknown,
  seed: number,
): ConcreteArithmeticQuestion {
  if (!isValidGrade(grade)) {
    throw new Error(`invalid grade: ${grade} (must be exactly 1 or "P")`);
  }

  const rng = createRng(seed);
  const isAddition = rng() < 0.5;
  return isAddition ? generateAddition(grade, seed, rng) : generateSubtraction(grade, seed, rng);
}
