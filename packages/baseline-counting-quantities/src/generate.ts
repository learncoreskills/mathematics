import { createRng, randInt } from "./rng.js";
import {
  COMPARE_GROUPS_COMPETENCY_ID,
  COUNTING_COMPETENCY_ID,
  DIGIT_COMPETENCY_ID,
  SUBITIZING_COMPETENCY_ID,
  type CountingQuantitiesQuestion,
  type Grade,
  type QuestionOption,
} from "./types.js";

const OBJECT_EMOJI = ["🍎", "⭐", "🔵", "🚗", "🐳"];

function isValidGrade(grade: unknown): grade is Grade {
  return grade === "P" || grade === 1;
}

function pickEmoji(rng: () => number): string {
  return OBJECT_EMOJI[randInt(rng, 0, OBJECT_EMOJI.length - 1)]!;
}

/** A shuffled 4-option digit list (0-9) that always includes `correctDigit` exactly once. */
function buildDigitOptions(
  rng: () => number,
  correctDigit: number,
): { options: QuestionOption[]; correctOptionId: string } {
  const distractors = new Set<number>();
  while (distractors.size < 3) {
    const candidate = randInt(rng, 0, 9);
    if (candidate !== correctDigit) distractors.add(candidate);
  }
  const digits = [correctDigit, ...distractors];
  for (let i = digits.length - 1; i > 0; i--) {
    const j = randInt(rng, 0, i);
    const temp = digits[i]!;
    digits[i] = digits[j]!;
    digits[j] = temp;
  }
  return {
    options: digits.map((d) => ({ id: `digit-${d}`, label: String(d) })),
    correctOptionId: `digit-${correctDigit}`,
  };
}

function generateCounting(grade: Grade, seed: number, rng: () => number): CountingQuantitiesQuestion {
  const count = randInt(rng, 1, 20);
  return {
    id: `baseline-counting-quantities-counting-${grade}-${seed}`,
    kind: "counting",
    grade,
    competencyId: COUNTING_COMPETENCY_ID,
    count,
    emoji: pickEmoji(rng),
    correctAnswer: count,
  };
}

function generateSubitizing(grade: Grade, seed: number, rng: () => number): CountingQuantitiesQuestion {
  const count = randInt(rng, 1, 5);
  return {
    id: `baseline-counting-quantities-subitizing-${grade}-${seed}`,
    kind: "subitizing",
    grade,
    competencyId: SUBITIZING_COMPETENCY_ID,
    count,
    emoji: pickEmoji(rng),
    correctAnswer: count,
  };
}

function generateDigit(grade: Grade, seed: number, rng: () => number): CountingQuantitiesQuestion {
  const count = randInt(rng, 0, 9);
  const emoji = pickEmoji(rng);
  const { options, correctOptionId } = buildDigitOptions(rng, count);
  return {
    id: `baseline-counting-quantities-digit-${grade}-${seed}`,
    kind: "digit",
    grade,
    competencyId: DIGIT_COMPETENCY_ID,
    count,
    emoji,
    options,
    correctOptionId,
  };
}

function generateCompareGroups(
  grade: Grade,
  seed: number,
  rng: () => number,
): CountingQuantitiesQuestion {
  const leftCount = randInt(rng, 1, 10);
  let rightCount = randInt(rng, 1, 10);
  while (rightCount === leftCount) {
    rightCount = randInt(rng, 1, 10);
  }
  const leftEmoji = pickEmoji(rng);
  const rightEmoji = pickEmoji(rng);
  const correctOptionId: "left" | "right" = leftCount > rightCount ? "left" : "right";
  return {
    id: `baseline-counting-quantities-compare-groups-${grade}-${seed}`,
    kind: "compare-groups",
    grade,
    competencyId: COMPARE_GROUPS_COMPETENCY_ID,
    leftCount,
    rightCount,
    leftEmoji,
    rightEmoji,
    options: [
      { id: "left", label: "Left group" },
      { id: "right", label: "Right group" },
    ],
    correctOptionId,
  };
}

/**
 * Deterministic: same (grade, seed) always returns a deep-equal CountingQuantitiesQuestion. The
 * first RNG draw picks which of the four baseline skills this question targets
 * (contracts/baseline-plugin.contract.md rule 5: one competency per generated question); the rest
 * of the draws generate that skill's content. Throws if grade is not exactly 1 (this competency
 * group's only difficulty level — gradeCount: 1).
 */
export function generateCountingQuantitiesQuestion(
  grade: unknown,
  seed: number,
): CountingQuantitiesQuestion {
  if (!isValidGrade(grade)) {
    throw new Error(`invalid grade: ${grade} (must be exactly 1 or "P")`);
  }

  const rng = createRng(seed);
  const kindIndex = randInt(rng, 0, 3);
  switch (kindIndex) {
    case 0:
      return generateCounting(grade, seed, rng);
    case 1:
      return generateSubitizing(grade, seed, rng);
    case 2:
      return generateDigit(grade, seed, rng);
    default:
      return generateCompareGroups(grade, seed, rng);
  }
}
