import { createRng, randInt } from "./rng.js";
import type { Direction, Grade, QuestionOption, RomanNumeralsQuestion } from "./types.js";

const ROMAN_VALUES: [number, string][] = [
  [1000, "M"],
  [900, "CM"],
  [500, "D"],
  [400, "CD"],
  [100, "C"],
  [90, "XC"],
  [50, "L"],
  [40, "XL"],
  [10, "X"],
  [9, "IX"],
  [5, "V"],
  [4, "IV"],
  [1, "I"],
];

/** Pure. Standard subtractive-notation Roman numeral for 1 <= n <= 1000. */
export function toRoman(n: number): string {
  let remaining = n;
  let result = "";
  for (const [value, symbol] of ROMAN_VALUES) {
    while (remaining >= value) {
      result += symbol;
      remaining -= value;
    }
  }
  return result;
}

function isValidGrade(grade: unknown): grade is Grade {
  return Number.isInteger(grade) && (grade as number) >= 1 && (grade as number) <= 5;
}

const GRADE_RANGES: Record<Grade, [number, number]> = {
  1: [1, 10],
  2: [1, 50],
  3: [1, 100],
  4: [1, 500],
  5: [1, 1000],
};

/** Grades 1-3 always read; grades 4-5 randomly read or write (50/50). */
function pickDirection(grade: Grade, rng: () => number): Direction {
  if (grade <= 3) {
    return "read";
  }
  return rng() < 0.5 ? "read" : "write";
}

/** Fisher-Yates shuffle, driven entirely by the given RNG (same pattern as baseline-shape-recognition). */
function shuffle<T>(items: T[], rng: () => number): T[] {
  const result = items.slice();
  for (let i = result.length - 1; i > 0; i--) {
    const j = randInt(rng, 0, i);
    const temp = result[i]!;
    result[i] = result[j]!;
    result[j] = temp;
  }
  return result;
}

/**
 * Up to `count` distinct in-range numbers near `n` (n±1, n±5, ...), excluding `n` itself. Falls
 * back to any other in-range number if not enough distinct nearby ones exist.
 */
export function pickNearbyNumbers(n: number, min: number, max: number, count: number): number[] {
  const candidates = new Set<number>();
  const offsets = [1, -1, 5, -5, 2, -2, 10, -10, 3, -3, 7, -7];
  for (const offset of offsets) {
    if (candidates.size >= count) break;
    const candidate = n + offset;
    if (candidate >= min && candidate <= max && candidate !== n) {
      candidates.add(candidate);
    }
  }
  let fallback = min;
  while (candidates.size < count && fallback <= max) {
    if (fallback !== n) {
      candidates.add(fallback);
    }
    fallback++;
  }
  return Array.from(candidates).slice(0, count);
}

interface QuestionContent {
  prompt: string;
  options: QuestionOption[];
  correctOptionId: string;
}

/** "read": prompt shows the Roman numeral for N, options are 4 numbers including N. */
function buildReadQuestion(n: number, range: [number, number], rng: () => number): QuestionContent {
  const [min, max] = range;
  const distractors = pickNearbyNumbers(n, min, max, 3);
  const numbers = shuffle([n, ...distractors], rng);
  const options = numbers.map((num, i) => ({ id: `opt-${i}`, label: String(num) }));
  const correctIndex = numbers.indexOf(n);
  return {
    prompt: `Which number does the Roman numeral ${toRoman(n)} represent?`,
    options,
    correctOptionId: `opt-${correctIndex}`,
  };
}

/** "write": prompt shows N, options are 4 Roman numerals including toRoman(N). */
function buildWriteQuestion(n: number, range: [number, number], rng: () => number): QuestionContent {
  const [min, max] = range;
  const distractorNumbers = pickNearbyNumbers(n, min, max, 3);
  const numerals = shuffle([toRoman(n), ...distractorNumbers.map(toRoman)], rng);
  const options = numerals.map((label, i) => ({ id: `opt-${i}`, label }));
  const correctIndex = numerals.indexOf(toRoman(n));
  return {
    prompt: `Which Roman numeral represents ${n}?`,
    options,
    correctOptionId: `opt-${correctIndex}`,
  };
}

/**
 * Deterministic: same (grade, seed) always returns a deep-equal RomanNumeralsQuestion. Throws if
 * grade is not an integer in 1..5.
 */
export function generateRomanNumeralsQuestion(grade: unknown, seed: number): RomanNumeralsQuestion {
  if (!isValidGrade(grade)) {
    throw new Error(`invalid grade: ${grade} (must be an integer in 1..5)`);
  }

  const rng = createRng(seed);
  const range = GRADE_RANGES[grade];
  const direction = pickDirection(grade, rng);
  const n = randInt(rng, range[0], range[1]);

  const { prompt, options, correctOptionId } =
    direction === "read" ? buildReadQuestion(n, range, rng) : buildWriteQuestion(n, range, rng);

  return {
    id: `number-sense-roman-numerals-${grade}-${seed}`,
    grade,
    direction,
    prompt,
    options,
    correctOptionId,
  };
}
