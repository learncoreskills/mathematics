import { createRng, randInt } from "./rng.js";
import type { Grade, ShapeName, ShapeRecognitionQuestion } from "./types.js";

const SHAPES: { name: ShapeName; emoji: string }[] = [
  { name: "circle", emoji: "🔵" },
  { name: "square", emoji: "🟥" },
  { name: "triangle", emoji: "🔺" },
  { name: "rectangle", emoji: "▭" },
];

function isValidGrade(grade: unknown): grade is Grade {
  return grade === "P" || grade === 1;
}

/** Fisher-Yates shuffle of `SHAPES`' names, driven entirely by the given RNG. */
function shuffledShapeNames(rng: () => number): ShapeName[] {
  const names = SHAPES.map((s) => s.name);
  for (let i = names.length - 1; i > 0; i--) {
    const j = randInt(rng, 0, i);
    const temp = names[i]!;
    names[i] = names[j]!;
    names[j] = temp;
  }
  return names;
}

/**
 * Deterministic: same (grade, seed) always returns a deep-equal ShapeRecognitionQuestion. Throws
 * if grade is not exactly 1 or "P" (this competency's only difficulty level, gradeCount: 1).
 */
export function generateShapeRecognitionQuestion(
  grade: unknown,
  seed: number,
): ShapeRecognitionQuestion {
  if (!isValidGrade(grade)) {
    throw new Error(`invalid grade: ${grade} (must be exactly 1 or "P")`);
  }

  const rng = createRng(seed);
  const correct = SHAPES[randInt(rng, 0, SHAPES.length - 1)]!;
  const options = shuffledShapeNames(rng).map((name) => ({ id: `shape-${name}`, label: name }));

  return {
    id: `baseline-shape-recognition-${grade}-${seed}`,
    grade,
    shape: correct.name,
    emoji: correct.emoji,
    options,
    correctOptionId: `shape-${correct.name}`,
  };
}
