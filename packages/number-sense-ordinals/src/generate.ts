import { ordinalWord } from "./ordinal.js";
import { createRng, randInt } from "./rng.js";
import type { Grade, OrdinalsQuestion, OrdinalsQuestionKind, QuestionOption } from "./types.js";

/** Per-grade max cardinal number (spec 020's data-model.md). */
const MAX_BY_GRADE: Record<Grade, number> = {
  1: 5,
  2: 10,
  3: 20,
  4: 50,
  5: 100,
};

function isValidGrade(grade: unknown): grade is Grade {
  return typeof grade === "number" && Number.isInteger(grade) && grade >= 1 && grade <= 5;
}

interface OptionSeed {
  label: string;
  correct: boolean;
}

/** Fisher-Yates shuffle, driven entirely by the given RNG. */
function shuffledSeeds(seeds: OptionSeed[], rng: () => number): OptionSeed[] {
  const shuffled = seeds.slice();
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = randInt(rng, 0, i);
    const temp = shuffled[i]!;
    shuffled[i] = shuffled[j]!;
    shuffled[j] = temp;
  }
  return shuffled;
}

/** Shuffles the seeds, then assigns ids "opt-0".."opt-3" in the shuffled order. */
function buildOptions(
  seeds: OptionSeed[],
  rng: () => number,
): { options: QuestionOption[]; correctOptionId: string } {
  const shuffled = shuffledSeeds(seeds, rng);
  const options = shuffled.map((seed, i) => ({ id: `opt-${i}`, label: seed.label }));
  const correctIndex = shuffled.findIndex((seed) => seed.correct);
  return { options, correctOptionId: options[correctIndex]!.id };
}

/** Candidate numbers near n (n-1, n+1, n+2, n-2, n+3, n-3), filtered to [1, max], excluding n. */
function nearbyNumbers(n: number, max: number): number[] {
  const candidates = [n - 1, n + 1, n + 2, n - 2, n + 3, n - 3];
  const seen = new Set<number>();
  const result: number[] = [];
  for (const c of candidates) {
    if (c >= 1 && c <= max && c !== n && !seen.has(c)) {
      seen.add(c);
      result.push(c);
    }
  }
  return result;
}

/**
 * `count` distinct numbers in [1, max], preferring `preferred` in order, falling back to any
 * other in-range number (excluding `exclude`) so `count` is always reached.
 */
export function fillDistractorNumbers(
  preferred: number[],
  exclude: Set<number>,
  max: number,
  count: number,
): number[] {
  const used = new Set(exclude);
  const result: number[] = [];
  for (const n of preferred) {
    if (result.length >= count) break;
    if (!used.has(n)) {
      result.push(n);
      used.add(n);
    }
  }
  for (let candidate = 1; candidate <= max && result.length < count; candidate++) {
    if (!used.has(candidate)) {
      result.push(candidate);
      used.add(candidate);
    }
  }
  return result;
}

/** Builds the 4 shuffled options (1 correct + 3 distractors) for cardinal number n, labelled via labelFor. */
function buildQuestionOptions(
  n: number,
  max: number,
  rng: () => number,
  labelFor: (value: number) => string,
): { options: QuestionOption[]; correctOptionId: string } {
  const distractors = fillDistractorNumbers(nearbyNumbers(n, max), new Set([n]), max, 3);
  const seeds: OptionSeed[] = [
    { label: labelFor(n), correct: true },
    ...distractors.map((d) => ({ label: labelFor(d), correct: false })),
  ];
  return buildOptions(seeds, rng);
}

/**
 * Deterministic: same (grade, seed) always returns a deep-equal OrdinalsQuestion. Throws if
 * grade is not an integer in 1..5.
 */
export function generateOrdinalsQuestion(grade: unknown, seed: number): OrdinalsQuestion {
  if (!isValidGrade(grade)) {
    throw new Error(`invalid grade: ${grade} (must be an integer in 1..5)`);
  }

  const max = MAX_BY_GRADE[grade];
  const rng = createRng(seed);
  const kind: OrdinalsQuestionKind = rng() < 0.5 ? "number-to-word" : "word-to-number";
  const n = randInt(rng, 1, max);

  const { options, correctOptionId } =
    kind === "number-to-word"
      ? buildQuestionOptions(n, max, rng, ordinalWord)
      : buildQuestionOptions(n, max, rng, String);

  const prompt =
    kind === "number-to-word"
      ? `What is the ordinal (position) word for ${n}?`
      : `Which number is ${ordinalWord(n)}?`;

  return {
    id: `number-sense-ordinals-${grade}-${seed}`,
    grade,
    kind,
    prompt,
    options,
    correctOptionId,
  };
}
