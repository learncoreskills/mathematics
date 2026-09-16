import { createRng, randInt } from "./rng.js";
import type { Grade, QuestionOption, RoundingQuestion } from "./types.js";

function isValidGrade(grade: number): grade is Grade {
  return Number.isInteger(grade) && grade >= 1 && grade <= 5;
}

/**
 * Rounds a non-negative integer `value` to the nearest multiple of `targetUnit`, rounding a value
 * sitting exactly halfway between two multiples UP (toward positive infinity) — e.g.
 * roundHalfUp(25, 10) === 30, not 20 (contract rule 7 / spec.md FR-010). Pure integer arithmetic
 * (remainder + subtraction) only — never float division/multiplication — so the rounding
 * convention can't silently drift and this can't introduce floating-point artifacts.
 */
export function roundHalfUp(value: number, targetUnit: number): number {
  const remainder = value % targetUnit;
  const lower = value - remainder;
  return remainder * 2 >= targetUnit ? lower + targetUnit : lower;
}

/** The nearest multiple of `unit` at or below `value`. Pure integer arithmetic. */
function flooredMultiple(value: number, unit: number): number {
  return value - (value % unit);
}

/** The nearest multiple of `unit` at or above `value`. Pure integer arithmetic. */
function ceiledMultiple(value: number, unit: number): number {
  const remainder = value % unit;
  return remainder === 0 ? value : value - remainder + unit;
}

/**
 * Formats a non-negative integer `value` — understood as scaled by `10 ** decimalPlaces` — as a
 * decimal string built directly from its digits (e.g. formatScaled(347, 2) === "3.47",
 * formatScaled(5, 2) === "0.05"). Never divides or multiplies floats to get there, so it can't
 * produce artifacts like "0.049999999999999996".
 */
function formatScaled(value: number, decimalPlaces: number): string {
  const digits = String(value).padStart(decimalPlaces + 1, "0");
  const whole = digits.slice(0, -decimalPlaces);
  const frac = digits.slice(-decimalPlaces);
  return `${whole}.${frac}`;
}

/**
 * Picks 3 labels distinct from `correctLabel` (and from each other) out of `candidateLabels`, in
 * order. If those run short (or collide), falls back to `fallback(k)` for k = 1, 2, 3, ... —
 * called with strictly increasing k until 3 distinct labels have been found.
 */
export function pickDistractorLabels(
  correctLabel: string,
  candidateLabels: string[],
  fallback: (k: number) => string,
): string[] {
  const seen = new Set<string>([correctLabel]);
  const picked: string[] = [];

  for (const label of candidateLabels) {
    if (seen.has(label)) continue;
    seen.add(label);
    picked.push(label);
    if (picked.length === 3) return picked;
  }

  let k = 1;
  while (picked.length < 3) {
    const label = fallback(k);
    k += 1;
    if (!seen.has(label)) {
      seen.add(label);
      picked.push(label);
    }
  }
  return picked;
}

/**
 * Assembles a RoundingQuestion: shuffles the correct label in among the 3 distractor labels
 * (Fisher-Yates, driven entirely by the given rng — same pattern as number-sense-odd-even's
 * shuffle helper) and assigns "opt-0".."opt-3" ids.
 */
function buildQuestion(
  grade: Grade,
  seed: number,
  rng: () => number,
  prompt: string,
  correctLabel: string,
  distractorLabels: string[],
): RoundingQuestion {
  const entries: { label: string; isCorrect: boolean }[] = [
    { label: correctLabel, isCorrect: true },
    ...distractorLabels.map((label) => ({ label, isCorrect: false })),
  ];

  // Fisher-Yates shuffle, driven entirely by the given RNG.
  for (let i = entries.length - 1; i > 0; i--) {
    const j = randInt(rng, 0, i);
    const temp = entries[i]!;
    entries[i] = entries[j]!;
    entries[j] = temp;
  }

  let correctOptionId = "";
  const options: QuestionOption[] = entries.map((entry, index) => {
    const id = `opt-${index}`;
    if (entry.isCorrect) {
      correctOptionId = id;
    }
    return { id, label: entry.label };
  });

  return {
    id: `place-value-rounding-${grade}-${seed}`,
    grade,
    prompt,
    options,
    correctOptionId,
  };
}

/** Per-grade generation range, rounding unit, and prompt label for grades 1-3 (data-model.md). */
const INTEGER_RANGE_MAX: Record<1 | 2 | 3, number> = { 1: 999, 2: 9999, 3: 99999 };
const INTEGER_UNIT: Record<1 | 2 | 3, number> = { 1: 10, 2: 100, 3: 1000 };
const INTEGER_TARGET_LABEL: Record<1 | 2 | 3, string> = { 1: "10", 2: "100", 3: "1,000" };

/** Grades 1-3: round an integer to the nearest 10 / 100 / 1,000. */
function generateIntegerRounding(
  grade: 1 | 2 | 3,
  seed: number,
  rng: () => number,
): RoundingQuestion {
  const unit = INTEGER_UNIT[grade];
  const n = randInt(rng, 0, INTEGER_RANGE_MAX[grade]);
  const correctValue = roundHalfUp(n, unit);
  const correctLabel = String(correctValue);

  // Plausible distractors: the wrong adjacent target (floor/ceil), the unrounded original number,
  // and values off by one or two units of the rounding precision.
  const candidateLabels = [
    flooredMultiple(n, unit),
    ceiledMultiple(n, unit),
    n,
    correctValue - unit,
    correctValue + unit,
    correctValue - 2 * unit,
    correctValue + 2 * unit,
  ]
    .filter((v) => v >= 0)
    .map(String);

  const distractorLabels = pickDistractorLabels(correctLabel, candidateLabels, (k) =>
    String(correctValue + (k + 2) * unit),
  );

  const prompt = `Round ${n} to the nearest ${INTEGER_TARGET_LABEL[grade]}.`;
  return buildQuestion(grade, seed, rng, prompt, correctLabel, distractorLabels);
}

/** Per-grade generation range and decimal formatting for grades 4-5 (data-model.md). */
const DECIMAL_CONFIG: Record<
  4 | 5,
  {
    maxScaled: number;
    sourceDecimalPlaces: number;
    targetDecimalPlaces: number;
    precisionLabel: string;
  }
> = {
  4: { maxScaled: 999, sourceDecimalPlaces: 2, targetDecimalPlaces: 1, precisionLabel: "1" },
  5: { maxScaled: 9999, sourceDecimalPlaces: 3, targetDecimalPlaces: 2, precisionLabel: "2" },
};

/** Both decimal grades round off exactly one decimal place, i.e. by a factor of 10. */
const DECIMAL_STEP = 10;

/** Grades 4-5: round a decimal to 1 or 2 decimal places. */
function generateDecimalRounding(
  grade: 4 | 5,
  seed: number,
  rng: () => number,
): RoundingQuestion {
  const { maxScaled, sourceDecimalPlaces, targetDecimalPlaces, precisionLabel } =
    DECIMAL_CONFIG[grade];

  // Generated as a scaled integer (hundredths for grade 4, thousandths for grade 5) so every
  // decimal string below is built from that integer's digits — never from float division.
  const scaled = randInt(rng, 0, maxScaled);
  const originalLabel = formatScaled(scaled, sourceDecimalPlaces);

  const roundedScaled = roundHalfUp(scaled, DECIMAL_STEP);
  // roundedScaled is always an exact multiple of DECIMAL_STEP, so this division is exact.
  const correctValue = roundedScaled / DECIMAL_STEP;
  const correctLabel = formatScaled(correctValue, targetDecimalPlaces);

  const flooredTarget = flooredMultiple(scaled, DECIMAL_STEP) / DECIMAL_STEP;
  const ceiledTarget = ceiledMultiple(scaled, DECIMAL_STEP) / DECIMAL_STEP;

  // Plausible distractors: the wrong adjacent target (floor/ceil), the unrounded original number
  // (shown at its own, finer precision), and values off by one or two units of precision.
  const candidateLabels = [
    formatScaled(flooredTarget, targetDecimalPlaces),
    formatScaled(ceiledTarget, targetDecimalPlaces),
    originalLabel,
    ...[correctValue - 1, correctValue + 1, correctValue - 2, correctValue + 2]
      .filter((v) => v >= 0)
      .map((v) => formatScaled(v, targetDecimalPlaces)),
  ];

  const distractorLabels = pickDistractorLabels(correctLabel, candidateLabels, (k) =>
    formatScaled(correctValue + k + 2, targetDecimalPlaces),
  );

  const precisionWord = precisionLabel === "1" ? "" : "s";
  const prompt = `Round ${originalLabel} to ${precisionLabel} decimal place${precisionWord}.`;
  return buildQuestion(grade, seed, rng, prompt, correctLabel, distractorLabels);
}

/**
 * Deterministic: same (grade, seed) always returns a deep-equal RoundingQuestion. Grades 1-3
 * round an integer to the nearest 10 / 100 / 1,000; grades 4-5 round a decimal to 1 / 2 decimal
 * places. Throws if grade is not an integer in 1..5.
 */
export function generateRoundingQuestion(grade: number, seed: number): RoundingQuestion {
  if (!isValidGrade(grade)) {
    throw new Error(`invalid grade: ${grade} (must be an integer in 1..5)`);
  }

  const rng = createRng(seed);
  if (grade === 1 || grade === 2 || grade === 3) {
    return generateIntegerRounding(grade, seed, rng);
  }
  return generateDecimalRounding(grade, seed, rng);
}
