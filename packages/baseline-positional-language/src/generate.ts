import { createRng, randInt } from "./rng.js";
import type { Grade, PositionalLanguageQuestion, Position } from "./types.js";

const SUBJECTS = ["🐱 the cat", "🐶 the dog", "⭐ the star", "🧸 the toy"];
const OBJECTS = ["📦 the box", "🪑 the chair", "🛏️ the bed", "🌳 the tree"];

const POSITIONS: Position[] = ["on", "under", "behind", "between", "next-to"];

const POSITION_LABELS: Record<Position, string> = {
  on: "on",
  under: "under",
  behind: "behind",
  between: "between",
  "next-to": "next to",
};

function isValidGrade(grade: unknown): grade is Grade {
  return grade === "P" || grade === 1;
}

/** A simple, deterministic text "scene" — layout alone hints at the relationship (no image asset). */
function buildScene(position: Position, subjectEmoji: string, objectAEmoji: string, objectBEmoji: string): string {
  switch (position) {
    case "on":
      return `${subjectEmoji}\n${objectAEmoji}`;
    case "under":
      return `${objectAEmoji}\n${subjectEmoji}`;
    case "behind":
      return `${objectAEmoji}${subjectEmoji}`;
    case "next-to":
      return `${subjectEmoji}  ${objectAEmoji}`;
    case "between":
      return `${objectAEmoji}  ${subjectEmoji}  ${objectBEmoji}`;
  }
}

/** Fisher-Yates shuffle of `POSITIONS`, driven entirely by the given RNG. */
function shuffledPositions(rng: () => number): Position[] {
  const positions = [...POSITIONS];
  for (let i = positions.length - 1; i > 0; i--) {
    const j = randInt(rng, 0, i);
    const temp = positions[i]!;
    positions[i] = positions[j]!;
    positions[j] = temp;
  }
  return positions;
}

/**
 * Deterministic: same (grade, seed) always returns a deep-equal PositionalLanguageQuestion.
 * Throws if grade is not exactly 1 (this competency's only difficulty level, gradeCount: 1).
 */
export function generatePositionalLanguageQuestion(
  grade: unknown,
  seed: number,
): PositionalLanguageQuestion {
  if (!isValidGrade(grade)) {
    throw new Error(`invalid grade: ${grade} (must be exactly 1 or "P")`);
  }

  const rng = createRng(seed);
  const position = POSITIONS[randInt(rng, 0, POSITIONS.length - 1)]!;
  const subject = SUBJECTS[randInt(rng, 0, SUBJECTS.length - 1)]!;
  const objectAIndex = randInt(rng, 0, OBJECTS.length - 1);
  let objectBIndex = randInt(rng, 0, OBJECTS.length - 1);
  while (objectBIndex === objectAIndex) {
    objectBIndex = randInt(rng, 0, OBJECTS.length - 1);
  }
  const objectA = OBJECTS[objectAIndex]!;
  const objectB = OBJECTS[objectBIndex]!;

  const subjectEmoji = subject.split(" ")[0]!;
  const objectAEmoji = objectA.split(" ")[0]!;
  const objectBEmoji = objectB.split(" ")[0]!;

  const options = shuffledPositions(rng).map((p) => ({ id: `position-${p}`, label: POSITION_LABELS[p] }));

  return {
    id: `baseline-positional-language-${grade}-${seed}`,
    grade,
    position,
    subjectLabel: subject,
    scene: buildScene(position, subjectEmoji, objectAEmoji, objectBEmoji),
    options,
    correctOptionId: `position-${position}`,
  };
}
