import { createRng, randInt } from "./rng.js";
import type { Grade, NegativeNumbersQuestion } from "./types.js";

type Range = readonly [number, number];
type CompareContext = "temperature" | "debt";

function isValidGrade(grade: number): grade is Grade {
  return Number.isInteger(grade) && grade >= 1 && grade <= 5;
}

/**
 * "position": pick a random integer N in `range`, ask what comes right after/before it (50/50).
 * Correct numeric answer is N+1 (after) or N-1 (before).
 */
function generatePositionQuestion(
  grade: Grade,
  seed: number,
  rng: () => number,
  range: Range,
): NegativeNumbersQuestion {
  const n = randInt(rng, range[0], range[1]);
  const direction = rng() < 0.5 ? "after" : "before";
  const numericAnswer = direction === "after" ? n + 1 : n - 1;

  return {
    id: `number-sense-negative-numbers-${grade}-${seed}`,
    grade,
    kind: "position",
    prompt: `What number comes right ${direction} ${n}?`,
    numericAnswer,
  };
}

/**
 * "compare": pick two distinct integers A, B in `range` (resampling B on a collision), present as
 * a 2-option choice labelled per `context`. Colder = smaller number; owes more = smaller (more
 * negative) number — in both cases the correct option is whichever number is numerically smaller.
 */
function generateCompareQuestion(
  grade: Grade,
  seed: number,
  rng: () => number,
  context: CompareContext,
  range: Range,
): NegativeNumbersQuestion {
  const a = randInt(rng, range[0], range[1]);
  let b = randInt(rng, range[0], range[1]);
  while (b === a) {
    b = randInt(rng, range[0], range[1]);
  }

  const prompt =
    context === "temperature"
      ? `Which is colder, ${a}° or ${b}°?`
      : `Who owes more money: someone who owes $${Math.abs(a)} or someone who owes $${Math.abs(b)}?`;

  const label = (value: number): string =>
    context === "temperature" ? `${value}°` : `owes $${Math.abs(value)}`;

  const correctOptionId = a < b ? "a" : "b";

  return {
    id: `number-sense-negative-numbers-${grade}-${seed}`,
    grade,
    kind: "compare",
    prompt,
    options: [
      { id: "a", label: label(a) },
      { id: "b", label: label(b) },
    ],
    correctOptionId,
  };
}

/**
 * Deterministic: same (grade, seed) always returns a deep-equal NegativeNumbersQuestion. Throws
 * if grade is not an integer in 1..5.
 *
 * Per-grade config (data-model.md):
 *  - grade 1: position, range [-10, 10]
 *  - grade 2: position, range [-20, 20]
 *  - grade 3: compare/temperature, range [-20, 20]
 *  - grade 4: compare/debt, range [-50, -1] (both A and B always negative)
 *  - grade 5: 50/50 position (range [-100, 100]) vs compare (50/50 temperature [-100, 100] or
 *    debt [-50, -1])
 */
export function generateNegativeNumbersQuestion(grade: number, seed: number): NegativeNumbersQuestion {
  if (!isValidGrade(grade)) {
    throw new Error(`invalid grade: ${grade} (must be an integer in 1..5)`);
  }

  const rng = createRng(seed);

  if (grade === 1) return generatePositionQuestion(grade, seed, rng, [-10, 10]);
  if (grade === 2) return generatePositionQuestion(grade, seed, rng, [-20, 20]);
  if (grade === 3) return generateCompareQuestion(grade, seed, rng, "temperature", [-20, 20]);
  if (grade === 4) return generateCompareQuestion(grade, seed, rng, "debt", [-50, -1]);

  // grade 5: 50/50 position vs compare; compare alternates context 50/50.
  if (rng() < 0.5) {
    return generatePositionQuestion(grade, seed, rng, [-100, 100]);
  }
  const context: CompareContext = rng() < 0.5 ? "temperature" : "debt";
  const range: Range = context === "debt" ? [-50, -1] : [-100, 100];
  return generateCompareQuestion(grade, seed, rng, context, range);
}
