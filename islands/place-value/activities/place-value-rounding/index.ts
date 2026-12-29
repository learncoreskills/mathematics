import { defineActivity, randInt, type ActivityQuestion, type Rng, type Translate } from "@learncoreskills/activity-kit";

import manifest from "./activity.json";
import en from "./strings.en.json";
import fr from "./strings.fr.json";

type Definition = Parameters<typeof defineActivity>[0];
type Option = { id: string; label: string };

/** Rounds a non-negative integer to the nearest multiple of `unit`; exact halves round up. Integer arithmetic only. */
function roundHalfUp(value: number, unit: number): number {
  const remainder = value % unit;
  const lower = value - remainder;
  return remainder * 2 >= unit ? lower + unit : lower;
}

function flooredMultiple(value: number, unit: number): number {
  return value - (value % unit);
}

function ceiledMultiple(value: number, unit: number): number {
  const remainder = value % unit;
  return remainder === 0 ? value : value - remainder + unit;
}

/** Formats `value / 10 ** decimalPlaces` from its digits, never through float division. */
function formatScaled(value: number, decimalPlaces: number): string {
  const digits = String(value).padStart(decimalPlaces + 1, "0");
  return `${digits.slice(0, -decimalPlaces)}.${digits.slice(-decimalPlaces)}`;
}

/** Picks 3 labels distinct from `correctLabel` and each other, falling back to `fallback(k)` if short. */
function pickDistractorLabels(correctLabel: string, candidates: string[], fallback: (k: number) => string): string[] {
  const seen = new Set<string>([correctLabel]);
  const picked: string[] = [];
  for (const label of candidates) {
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

/** Shuffles the correct label among the distractors (Fisher-Yates on the seeded rng) and assigns ids. */
function build(rng: Rng, value: string, correctLabel: string, distractors: string[]) {
  const entries = [
    { label: correctLabel, isCorrect: true },
    ...distractors.map((label) => ({ label, isCorrect: false })),
  ];
  for (let i = entries.length - 1; i > 0; i--) {
    const j = randInt(rng, 0, i);
    const temp = entries[i]!;
    entries[i] = entries[j]!;
    entries[j] = temp;
  }
  let correctId = "";
  const options: Option[] = entries.map((entry, index) => {
    const id = `opt-${index}`;
    if (entry.isCorrect) correctId = id;
    return { id, label: entry.label };
  });
  return { value, options, correctId };
}

const INTEGER_MAX: Record<number, number> = { 1: 999, 2: 9999, 3: 99999 };
const INTEGER_UNIT: Record<number, number> = { 1: 10, 2: 100, 3: 1000 };
const DECIMAL: Record<number, { maxScaled: number; source: number; target: number }> = {
  4: { maxScaled: 999, source: 2, target: 1 },
  5: { maxScaled: 9999, source: 3, target: 2 },
};
const DECIMAL_STEP = 10;

function integerRounding(tier: number, rng: Rng) {
  const unit = INTEGER_UNIT[tier]!;
  const n = randInt(rng, 0, INTEGER_MAX[tier]!);
  const correctValue = roundHalfUp(n, unit);
  const candidates = [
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
  const distractors = pickDistractorLabels(String(correctValue), candidates, (k) =>
    String(correctValue + (k + 2) * unit),
  );
  return build(rng, String(n), String(correctValue), distractors);
}

function decimalRounding(tier: number, rng: Rng) {
  const { maxScaled, source, target } = DECIMAL[tier]!;
  const scaled = randInt(rng, 0, maxScaled);
  const originalLabel = formatScaled(scaled, source);
  const correctValue = roundHalfUp(scaled, DECIMAL_STEP) / DECIMAL_STEP;
  const correctLabel = formatScaled(correctValue, target);
  const candidates = [
    formatScaled(flooredMultiple(scaled, DECIMAL_STEP) / DECIMAL_STEP, target),
    formatScaled(ceiledMultiple(scaled, DECIMAL_STEP) / DECIMAL_STEP, target),
    originalLabel,
    ...[correctValue - 1, correctValue + 1, correctValue - 2, correctValue + 2]
      .filter((v) => v >= 0)
      .map((v) => formatScaled(v, target)),
  ];
  const distractors = pickDistractorLabels(correctLabel, candidates, (k) =>
    formatScaled(correctValue + k + 2, target),
  );
  return build(rng, originalLabel, correctLabel, distractors);
}

export default defineActivity({
  // The JSON import types `format` as string; defineActivity validates the manifest when it is defined.
  manifest: manifest as Definition["manifest"],
  strings: { en, fr },
  generate(tier, rng: Rng) {
    const { value, options, correctId } = tier <= 3 ? integerRounding(tier, rng) : decimalRounding(tier, rng);
    return { value, options, correctId };
  },
  present(question: ActivityQuestion, t: Translate) {
    return {
      prompt: t(`promptTier${question.grade}`, { n: question.value as string }),
      options: question.options as Option[],
    };
  },
});
