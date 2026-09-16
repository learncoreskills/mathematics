import { createRng, randInt } from "./rng.js";
import type {
  Grade,
  PlaceValueUnderstandingQuestion,
  QuestionKind,
  QuestionOption,
} from "./types.js";

function isValidGrade(grade: number): grade is Grade {
  return Number.isInteger(grade) && grade >= 1 && grade <= 5;
}

/** One place in a number's place-value structure (e.g. "tens" = 10, "hundredths" = 0.01). */
export interface PlaceDef {
  name: string;
  /** The place's power-of-ten value (e.g. 10 for tens, 0.01 for hundredths). */
  value: number;
  /**
   * Number of digits after the decimal point this place's *value* is formatted with (0 for
   * whole-number places). Grade 5's fractional places only.
   */
  decimals: number;
}

export interface GradeConfig {
  /**
   * Every place making up the generated number, ascending by significance (least significant
   * first). Grade 5's order is fixed at [thousandths, hundredths, tenths, ones] —
   * formatNumberFromDigits and the compose-prompt builder both depend on this exact order.
   */
  composePlaces: PlaceDef[];
  /**
   * The subset of composePlaces eligible for a "digit-value" question (the feature's per-grade
   * scope). Grades 1-4: identical to composePlaces. Grade 5: excludes "ones".
   */
  scopePlaces: PlaceDef[];
  isDecimal: boolean;
}

const UNITS: PlaceDef = { name: "units", value: 1, decimals: 0 };
const TENS: PlaceDef = { name: "tens", value: 10, decimals: 0 };
const HUNDREDS: PlaceDef = { name: "hundreds", value: 100, decimals: 0 };
const THOUSANDS: PlaceDef = { name: "thousands", value: 1_000, decimals: 0 };
const TEN_THOUSANDS: PlaceDef = { name: "ten-thousands", value: 10_000, decimals: 0 };
const HUNDRED_THOUSANDS: PlaceDef = { name: "hundred-thousands", value: 100_000, decimals: 0 };
const MILLIONS: PlaceDef = { name: "millions", value: 1_000_000, decimals: 0 };
const ONES: PlaceDef = { name: "ones", value: 1, decimals: 0 };
const TENTHS: PlaceDef = { name: "tenths", value: 0.1, decimals: 1 };
const HUNDREDTHS: PlaceDef = { name: "hundredths", value: 0.01, decimals: 2 };
const THOUSANDTHS: PlaceDef = { name: "thousandths", value: 0.001, decimals: 3 };

const GRADE1_4_PLACES: Record<1 | 2 | 3 | 4, PlaceDef[]> = {
  1: [UNITS, TENS],
  2: [UNITS, TENS, HUNDREDS],
  3: [UNITS, TENS, HUNDREDS, THOUSANDS],
  4: [UNITS, TENS, HUNDREDS, THOUSANDS, TEN_THOUSANDS, HUNDRED_THOUSANDS, MILLIONS],
};

const GRADE5_COMPOSE_PLACES = [THOUSANDTHS, HUNDREDTHS, TENTHS, ONES];
const GRADE5_SCOPE_PLACES = [THOUSANDTHS, HUNDREDTHS, TENTHS];

export const GRADE_CONFIG: Record<Grade, GradeConfig> = {
  1: { composePlaces: GRADE1_4_PLACES[1], scopePlaces: GRADE1_4_PLACES[1], isDecimal: false },
  2: { composePlaces: GRADE1_4_PLACES[2], scopePlaces: GRADE1_4_PLACES[2], isDecimal: false },
  3: { composePlaces: GRADE1_4_PLACES[3], scopePlaces: GRADE1_4_PLACES[3], isDecimal: false },
  4: { composePlaces: GRADE1_4_PLACES[4], scopePlaces: GRADE1_4_PLACES[4], isDecimal: false },
  5: { composePlaces: GRADE5_COMPOSE_PLACES, scopePlaces: GRADE5_SCOPE_PLACES, isDecimal: true },
};

/**
 * Draws `count` distinct nonzero digits (1-9) via a Fisher-Yates shuffle driven by the given rng.
 * Shuffling the full 1-9 pool and taking a prefix guarantees pairwise-distinct nonzero digits on
 * the first draw — no rejection/resampling loop is needed to satisfy the "distinct nonzero digit
 * per place" invariant the feature's data-model.md requires, while still consuming only the
 * seeded rng stream.
 */
export function pickDistinctDigits(rng: () => number, count: number): number[] {
  const pool = [1, 2, 3, 4, 5, 6, 7, 8, 9];
  for (let i = pool.length - 1; i > 0; i--) {
    const j = randInt(rng, 0, i);
    const temp = pool[i]!;
    pool[i] = pool[j]!;
    pool[j] = temp;
  }
  return pool.slice(0, count);
}

/**
 * Formats the value of a single digit at a single place, e.g. (4, tens) -> "40",
 * (5, hundredths) -> "0.05". Built directly from the digit and the place's decimal exponent —
 * never via float division/multiplication for fractional places — so fractional values never
 * show floating-point artifacts.
 */
export function formatPlaceDigitValue(digit: number, place: PlaceDef): string {
  if (place.decimals === 0) {
    return String(digit * place.value);
  }
  return `0.${"0".repeat(place.decimals - 1)}${digit}`;
}

/**
 * Formats the full number from a digit-per-place array (parallel to config.composePlaces). Grade
 * 5 builds the decimal string directly by digit concatenation (never float arithmetic like
 * `n / 1000`) to stay exact and artifact-free.
 */
export function formatNumberFromDigits(config: GradeConfig, digits: number[]): string {
  if (!config.isDecimal) {
    const value = digits.reduce((sum, d, i) => sum + d * config.composePlaces[i]!.value, 0);
    return String(value);
  }
  // composePlaces is fixed as [thousandths, hundredths, tenths, ones] for the (only) decimal grade.
  const [thousandths, hundredths, tenths, ones] = digits;
  return `${ones}.${tenths}${hundredths}${thousandths}`;
}

function joinNaturally(parts: string[]): string {
  if (parts.length === 1) return parts[0]!;
  return `${parts.slice(0, -1).join(", ")} and ${parts[parts.length - 1]}`;
}

/** Fisher-Yates shuffle of candidate labels into "opt-0".."opt-3", driven by the given rng. */
function shuffleIntoOptions(
  rng: () => number,
  labels: string[],
  correctIndex: number,
): { options: QuestionOption[]; correctOptionId: string } {
  const entries = labels.map((label, i) => ({ label, isCorrect: i === correctIndex }));
  for (let i = entries.length - 1; i > 0; i--) {
    const j = randInt(rng, 0, i);
    const temp = entries[i]!;
    entries[i] = entries[j]!;
    entries[j] = temp;
  }

  let correctOptionId = "";
  const options = entries.map((entry, index) => {
    const id = `opt-${index}`;
    if (entry.isCorrect) correctOptionId = id;
    return { id, label: entry.label };
  });
  return { options, correctOptionId };
}

/**
 * Builds 3 distinct wrong value-strings for a "digit-value" question: the bare digit (the
 * classic digit/value confusion), the same digit applied at a neighboring in-scope place, the
 * selected place's value under one of the number's other digits, then off-by-one/two digit
 * substitutions, then (exhaustive fallback) any other unused digit at the selected place —
 * guaranteeing 3 results, all distinct from each other and from the correct value.
 */
export function buildDigitValueDistractors(
  scopePlaces: PlaceDef[],
  selectedIndex: number,
  digitsByPlaceName: Map<string, number>,
  correctValue: string,
): string[] {
  const selectedPlace = scopePlaces[selectedIndex]!;
  const selectedDigit = digitsByPlaceName.get(selectedPlace.name)!;
  const candidates: string[] = [];
  const seen = new Set<string>([correctValue]);

  function tryAdd(value: string): void {
    if (candidates.length >= 3 || seen.has(value)) return;
    seen.add(value);
    candidates.push(value);
  }

  // The classic "digit vs. value" confusion: the bare digit itself.
  tryAdd(String(selectedDigit));

  // The same digit at a neighboring in-scope place.
  if (selectedIndex > 0) {
    tryAdd(formatPlaceDigitValue(selectedDigit, scopePlaces[selectedIndex - 1]!));
  }
  if (selectedIndex < scopePlaces.length - 1) {
    tryAdd(formatPlaceDigitValue(selectedDigit, scopePlaces[selectedIndex + 1]!));
  }

  // A different digit (from elsewhere in the number) at the selected place.
  for (const [name, digit] of digitsByPlaceName) {
    if (name === selectedPlace.name) continue;
    tryAdd(formatPlaceDigitValue(digit, selectedPlace));
  }

  // Off-by-one/two digit errors at the selected place.
  for (const delta of [1, -1, 2, -2]) {
    const altDigit = selectedDigit + delta;
    if (altDigit >= 1 && altDigit <= 9) {
      tryAdd(formatPlaceDigitValue(altDigit, selectedPlace));
    }
  }

  // Exhaustive fallback: any other unused digit at the selected place.
  for (let d = 1; d <= 9 && candidates.length < 3; d++) {
    tryAdd(formatPlaceDigitValue(d, selectedPlace));
  }

  return candidates;
}

/**
 * Builds 3 distinct wrong candidate numbers for a "compose" question by perturbing the target's
 * digit-per-place assignment: swapping adjacent and near places (a digit assigned to the wrong
 * place), reversing the whole digit order, then off-by-one/two digit substitutions, then
 * (exhaustive fallback) substituting any unused digit — guaranteeing 3 results, all distinct from
 * each other and from the target.
 */
export function buildComposeDistractors(config: GradeConfig, digits: number[], target: string): string[] {
  const candidates: string[] = [];
  const seen = new Set<string>([target]);
  const k = digits.length;

  function tryAdd(variant: number[]): void {
    if (candidates.length >= 3) return;
    const label = formatNumberFromDigits(config, variant);
    if (seen.has(label)) return;
    seen.add(label);
    candidates.push(label);
  }

  // Swap each adjacent pair of places' digits.
  for (let i = 0; i < k - 1; i++) {
    const variant = digits.slice();
    const temp = variant[i]!;
    variant[i] = variant[i + 1]!;
    variant[i + 1] = temp;
    tryAdd(variant);
  }

  // Swap each pair two places apart.
  for (let i = 0; i + 2 < k; i++) {
    const variant = digits.slice();
    const temp = variant[i]!;
    variant[i] = variant[i + 2]!;
    variant[i + 2] = temp;
    tryAdd(variant);
  }

  // Reverse the whole digit order.
  tryAdd(digits.slice().reverse());

  // Off-by-one/two digit substitutions, one place at a time.
  for (let i = 0; i < k && candidates.length < 3; i++) {
    for (const delta of [1, -1, 2, -2]) {
      if (candidates.length >= 3) break;
      const altDigit = digits[i]! + delta;
      if (altDigit >= 1 && altDigit <= 9 && !digits.includes(altDigit)) {
        const variant = digits.slice();
        variant[i] = altDigit;
        tryAdd(variant);
      }
    }
  }

  // Exhaustive fallback: substitute any other unused digit at some place.
  for (let i = 0; i < k && candidates.length < 3; i++) {
    for (let d = 1; d <= 9 && candidates.length < 3; d++) {
      if (digits.includes(d)) continue;
      const variant = digits.slice();
      variant[i] = d;
      tryAdd(variant);
    }
  }

  return candidates;
}

/**
 * Everything generateQuestion computes internally, exposed so tests can independently verify
 * correctness (recomputing the expected digit-value/composed number from the same generation
 * parameters) without re-parsing the prompt string.
 */
export interface GenerationMeta {
  question: PlaceValueUnderstandingQuestion;
  config: GradeConfig;
  digits: number[];
  digitsByPlaceName: Map<string, number>;
  /** Only set for "digit-value" questions. */
  selectedPlace?: PlaceDef;
}

function generateDigitValue(
  grade: Grade,
  seed: number,
  rng: () => number,
  config: GradeConfig,
): GenerationMeta {
  const digits = pickDistinctDigits(rng, config.composePlaces.length);
  const digitsByPlaceName = new Map(
    config.composePlaces.map((p, i): [string, number] => [p.name, digits[i]!]),
  );
  const numberStr = formatNumberFromDigits(config, digits);

  const selectedIndex = randInt(rng, 0, config.scopePlaces.length - 1);
  const selectedPlace = config.scopePlaces[selectedIndex]!;
  const selectedDigit = digitsByPlaceName.get(selectedPlace.name)!;
  const correctValue = formatPlaceDigitValue(selectedDigit, selectedPlace);

  const distractors = buildDigitValueDistractors(
    config.scopePlaces,
    selectedIndex,
    digitsByPlaceName,
    correctValue,
  );
  const { options, correctOptionId } = shuffleIntoOptions(rng, [correctValue, ...distractors], 0);

  const question: PlaceValueUnderstandingQuestion = {
    id: `place-value-understanding-${grade}-${seed}`,
    grade,
    kind: "digit-value",
    prompt: `What is the value of the ${selectedPlace.name} digit in ${numberStr}?`,
    options,
    correctOptionId,
  };

  return { question, config, digits, digitsByPlaceName, selectedPlace };
}

function generateCompose(
  grade: Grade,
  seed: number,
  rng: () => number,
  config: GradeConfig,
): GenerationMeta {
  const digits = pickDistinctDigits(rng, config.composePlaces.length);
  const digitsByPlaceName = new Map(
    config.composePlaces.map((p, i): [string, number] => [p.name, digits[i]!]),
  );
  const target = formatNumberFromDigits(config, digits);

  const distractors = buildComposeDistractors(config, digits, target);
  const { options, correctOptionId } = shuffleIntoOptions(rng, [target, ...distractors], 0);

  const reversedPlaces = [...config.composePlaces].reverse();
  const reversedDigits = [...digits].reverse();
  const parts = reversedPlaces.map((place, i) => `${reversedDigits[i]} ${place.name}`);
  const verb = config.isDecimal ? "is" : "has";
  const prompt = `Which number ${verb} ${joinNaturally(parts)}?`;

  const question: PlaceValueUnderstandingQuestion = {
    id: `place-value-understanding-${grade}-${seed}`,
    grade,
    kind: "compose",
    prompt,
    options,
    correctOptionId,
  };

  return { question, config, digits, digitsByPlaceName };
}

/**
 * Deterministic: same (grade, seed) always returns a deep-equal GenerationMeta (and thus the same
 * question). Throws if grade is not an integer in 1..5.
 */
export function generatePlaceValueUnderstandingQuestionWithMeta(
  grade: number,
  seed: number,
): GenerationMeta {
  if (!isValidGrade(grade)) {
    throw new Error(`invalid grade: ${grade} (must be an integer in 1..5)`);
  }

  const rng = createRng(seed);
  const kind: QuestionKind = rng() < 0.5 ? "digit-value" : "compose";
  const config = GRADE_CONFIG[grade];

  return kind === "digit-value"
    ? generateDigitValue(grade, seed, rng, config)
    : generateCompose(grade, seed, rng, config);
}

/**
 * Deterministic: same (grade, seed) always returns a deep-equal PlaceValueUnderstandingQuestion.
 * Throws if grade is not an integer in 1..5.
 */
export function generatePlaceValueUnderstandingQuestion(
  grade: number,
  seed: number,
): PlaceValueUnderstandingQuestion {
  return generatePlaceValueUnderstandingQuestionWithMeta(grade, seed).question;
}
