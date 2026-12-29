import { defineActivity, randInt, shuffle, type Rng } from "@learncoreskills/activity-kit";

import manifest from "./activity.json";
import en from "./strings.en.json";
import fr from "./strings.fr.json";

type Definition = Parameters<typeof defineActivity>[0];

/** One place in a number's place-value structure (e.g. "tens" = 10, "hundredths" = 0.01). */
interface PlaceDef {
  name: string;
  value: number;
  /** Digits after the decimal point this place's value is formatted with (0 for whole places). */
  decimals: number;
}

interface TierConfig {
  /** Every place making up the number, least significant first. Tier 5 is fixed: thousandths..ones. */
  composePlaces: PlaceDef[];
  /** Places eligible for a "digit-value" question. */
  scopePlaces: PlaceDef[];
  isDecimal: boolean;
}

const place = (name: string, value: number, decimals = 0): PlaceDef => ({ name, value, decimals });

const UNITS = place("units", 1);
const TENS = place("tens", 10);
const HUNDREDS = place("hundreds", 100);
const THOUSANDS = place("thousands", 1_000);
const TEN_THOUSANDS = place("ten-thousands", 10_000);
const HUNDRED_THOUSANDS = place("hundred-thousands", 100_000);
const MILLIONS = place("millions", 1_000_000);
const ONES = place("ones", 1);
const TENTHS = place("tenths", 0.1, 1);
const HUNDREDTHS = place("hundredths", 0.01, 2);
const THOUSANDTHS = place("thousandths", 0.001, 3);

const WHOLE: Record<number, PlaceDef[]> = {
  1: [UNITS, TENS],
  2: [UNITS, TENS, HUNDREDS],
  3: [UNITS, TENS, HUNDREDS, THOUSANDS],
  4: [UNITS, TENS, HUNDREDS, THOUSANDS, TEN_THOUSANDS, HUNDRED_THOUSANDS, MILLIONS],
};

const CONFIG: Record<number, TierConfig> = {
  1: { composePlaces: WHOLE[1]!, scopePlaces: WHOLE[1]!, isDecimal: false },
  2: { composePlaces: WHOLE[2]!, scopePlaces: WHOLE[2]!, isDecimal: false },
  3: { composePlaces: WHOLE[3]!, scopePlaces: WHOLE[3]!, isDecimal: false },
  4: { composePlaces: WHOLE[4]!, scopePlaces: WHOLE[4]!, isDecimal: false },
  5: {
    composePlaces: [THOUSANDTHS, HUNDREDTHS, TENTHS, ONES],
    scopePlaces: [THOUSANDTHS, HUNDREDTHS, TENTHS],
    isDecimal: true,
  },
};

/** Draws `count` distinct nonzero digits (1-9) via a Fisher-Yates shuffle of the 1-9 pool. */
function pickDistinctDigits(rng: Rng, count: number): number[] {
  return shuffle(rng, [1, 2, 3, 4, 5, 6, 7, 8, 9]).slice(0, count);
}

/** Value of one digit at one place, built by string so decimals never show float artifacts. */
function formatPlaceDigitValue(digit: number, p: PlaceDef): string {
  if (p.decimals === 0) return String(digit * p.value);
  return `0.${"0".repeat(p.decimals - 1)}${digit}`;
}

function formatNumberFromDigits(config: TierConfig, digits: number[]): string {
  if (!config.isDecimal) {
    return String(digits.reduce((sum, d, i) => sum + d * config.composePlaces[i]!.value, 0));
  }
  const [thousandths, hundredths, tenths, ones] = digits;
  return `${ones}.${tenths}${hundredths}${thousandths}`;
}

function digitValueDistractors(
  scopePlaces: PlaceDef[],
  selectedIndex: number,
  digitsByPlaceName: Map<string, number>,
  correctValue: string,
): string[] {
  const selectedPlace = scopePlaces[selectedIndex]!;
  const selectedDigit = digitsByPlaceName.get(selectedPlace.name)!;
  const candidates: string[] = [];
  const seen = new Set<string>([correctValue]);
  const tryAdd = (value: string): void => {
    if (candidates.length >= 3 || seen.has(value)) return;
    seen.add(value);
    candidates.push(value);
  };
  // The classic "digit vs. value" confusion: the bare digit itself.
  tryAdd(String(selectedDigit));
  if (selectedIndex > 0) tryAdd(formatPlaceDigitValue(selectedDigit, scopePlaces[selectedIndex - 1]!));
  if (selectedIndex < scopePlaces.length - 1) {
    tryAdd(formatPlaceDigitValue(selectedDigit, scopePlaces[selectedIndex + 1]!));
  }
  for (const [name, digit] of digitsByPlaceName) {
    if (name === selectedPlace.name) continue;
    tryAdd(formatPlaceDigitValue(digit, selectedPlace));
  }
  for (const delta of [1, -1, 2, -2]) {
    const alt = selectedDigit + delta;
    if (alt >= 1 && alt <= 9) tryAdd(formatPlaceDigitValue(alt, selectedPlace));
  }
  for (let d = 1; d <= 9 && candidates.length < 3; d++) tryAdd(formatPlaceDigitValue(d, selectedPlace));
  return candidates;
}

function composeDistractors(config: TierConfig, digits: number[], target: string): string[] {
  const candidates: string[] = [];
  const seen = new Set<string>([target]);
  const k = digits.length;
  const tryAdd = (variant: number[]): void => {
    if (candidates.length >= 3) return;
    const label = formatNumberFromDigits(config, variant);
    if (seen.has(label)) return;
    seen.add(label);
    candidates.push(label);
  };
  for (let i = 0; i < k - 1; i++) {
    const variant = digits.slice();
    [variant[i], variant[i + 1]] = [variant[i + 1]!, variant[i]!];
    tryAdd(variant);
  }
  for (let i = 0; i + 2 < k; i++) {
    const variant = digits.slice();
    [variant[i], variant[i + 2]] = [variant[i + 2]!, variant[i]!];
    tryAdd(variant);
  }
  tryAdd(digits.slice().reverse());
  for (let i = 0; i < k && candidates.length < 3; i++) {
    for (const delta of [1, -1, 2, -2]) {
      if (candidates.length >= 3) break;
      const alt = digits[i]! + delta;
      if (alt >= 1 && alt <= 9 && !digits.includes(alt)) {
        const variant = digits.slice();
        variant[i] = alt;
        tryAdd(variant);
      }
    }
  }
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

/** Shuffles labels into "opt-0".."opt-3" and returns the id of the first (correct) label. */
function toOptions(rng: Rng, labels: string[]): { options: { id: string; label: string }[]; correctId: string } {
  const entries = shuffle(
    rng,
    labels.map((label, i) => ({ label, isCorrect: i === 0 })),
  );
  let correctId = "";
  const options = entries.map((entry, index) => {
    const id = `opt-${index}`;
    if (entry.isCorrect) correctId = id;
    return { id, label: entry.label };
  });
  return { options, correctId };
}

export default defineActivity({
  // The JSON import types `format` as string; defineActivity validates the manifest when it is defined.
  manifest: manifest as Definition["manifest"],
  strings: { en, fr },
  generate(tier, rng) {
    const kind = rng() < 0.5 ? "digit-value" : "compose";
    const config = CONFIG[tier]!;
    const digits = pickDistinctDigits(rng, config.composePlaces.length);
    const digitsByPlaceName = new Map(config.composePlaces.map((p, i): [string, number] => [p.name, digits[i]!]));
    const numberStr = formatNumberFromDigits(config, digits);

    if (kind === "digit-value") {
      const selectedIndex = randInt(rng, 0, config.scopePlaces.length - 1);
      const selected = config.scopePlaces[selectedIndex]!;
      const correctValue = formatPlaceDigitValue(digitsByPlaceName.get(selected.name)!, selected);
      const distractors = digitValueDistractors(config.scopePlaces, selectedIndex, digitsByPlaceName, correctValue);
      const { options, correctId } = toOptions(rng, [correctValue, ...distractors]);
      return { kind, numberStr, placeName: selected.name, options, correctId };
    }

    const distractors = composeDistractors(config, digits, numberStr);
    const { options, correctId } = toOptions(rng, [numberStr, ...distractors]);
    const parts = [...config.composePlaces]
      .reverse()
      .map((p, i) => ({ digit: [...digits].reverse()[i]!, placeName: p.name }));
    return { kind, isDecimal: config.isDecimal, parts, options, correctId };
  },
  present(question, t) {
    const options = question.options as { id: string; label: string }[];
    if (question.kind === "digit-value") {
      return {
        prompt: t("digit-value", {
          place: t(`place.${question.placeName as string}`),
          number: question.numberStr as string,
        }),
        options,
      };
    }
    const parts = (question.parts as { digit: number; placeName: string }[]).map((p) =>
      t("part", { digit: p.digit, place: t(`place.${p.placeName}`) }),
    );
    const joined =
      parts.length === 1 ? parts[0]! : `${parts.slice(0, -1).join(", ")} ${t("and")} ${parts[parts.length - 1]!}`;
    return { prompt: t(question.isDecimal ? "compose.is" : "compose.has", { parts: joined }), options };
  },
});
