import { createRng, randInt } from "./rng.js";
import type { Attribute, DirectComparisonQuestion, Grade } from "./types.js";

const OBJECTS_BY_ATTRIBUTE: Record<Attribute, string[]> = {
  length: ["🐛 the worm", "🐍 the snake", "✏️ the pencil", "🪱 the rope"],
  weight: ["🪶 the feather", "📚 the book", "🐘 the elephant", "🪨 the rock"],
  capacity: ["☕ the cup", "🪣 the bucket", "🧴 the bottle", "🛁 the bathtub"],
};

const ATTRIBUTES: Attribute[] = ["length", "weight", "capacity"];

const PROMPT_BY_ATTRIBUTE: Record<Attribute, string> = {
  length: "Which one is longer?",
  weight: "Which one is heavier?",
  capacity: "Which one holds more?",
};

function isValidGrade(grade: unknown): grade is Grade {
  return grade === "P" || grade === 1;
}

/** Picks two distinct objects for the given attribute, at index positions i != j. */
function pickTwoObjects(rng: () => number, objects: string[]): [string, string] {
  const i = randInt(rng, 0, objects.length - 1);
  let j = randInt(rng, 0, objects.length - 1);
  while (j === i) {
    j = randInt(rng, 0, objects.length - 1);
  }
  return [objects[i]!, objects[j]!];
}

/**
 * Deterministic: same (grade, seed) always returns a deep-equal DirectComparisonQuestion. Throws
 * if grade is not exactly 1 (this competency's only difficulty level, gradeCount: 1). The two
 * objects and which one is "more" (by the attribute's own magnitude) are both derived from the
 * seeded RNG only.
 */
export function generateDirectComparisonQuestion(
  grade: unknown,
  seed: number,
): DirectComparisonQuestion {
  if (!isValidGrade(grade)) {
    throw new Error(`invalid grade: ${grade} (must be exactly 1 or "P")`);
  }

  const rng = createRng(seed);
  const attribute = ATTRIBUTES[randInt(rng, 0, ATTRIBUTES.length - 1)]!;
  const [labelA, labelB] = pickTwoObjects(rng, OBJECTS_BY_ATTRIBUTE[attribute]);
  const correctIsA = rng() < 0.5;

  const optionA = { id: "a", label: labelA };
  const optionB = { id: "b", label: labelB };

  return {
    id: `baseline-direct-comparison-${attribute}-${grade}-${seed}`,
    grade,
    attribute,
    prompt: PROMPT_BY_ATTRIBUTE[attribute],
    options: [optionA, optionB],
    correctOptionId: correctIsA ? "a" : "b",
  };
}
