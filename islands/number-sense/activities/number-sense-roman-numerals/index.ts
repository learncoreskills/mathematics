import { defineActivity, randInt, shuffle, type ActivityQuestion, type Rng, type Translate } from "@learncoreskills/activity-kit";

import manifest from "./activity.json";
import en from "./strings.en.json";
import fr from "./strings.fr.json";

type Definition = Parameters<typeof defineActivity>[0];
type Option = { id: string; label: string };

const ROMAN_VALUES: [number, string][] = [
  [1000, "M"], [900, "CM"], [500, "D"], [400, "CD"], [100, "C"], [90, "XC"],
  [50, "L"], [40, "XL"], [10, "X"], [9, "IX"], [5, "V"], [4, "IV"], [1, "I"],
];

/** Standard subtractive-notation Roman numeral for 1 <= n <= 1000. */
function toRoman(n: number): string {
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

const RANGES: Record<number, [number, number]> = {
  1: [1, 10],
  2: [1, 50],
  3: [1, 100],
  4: [1, 500],
  5: [1, 1000],
};

/** Up to `count` distinct in-range numbers near `n`, excluding `n`; falls back to any other in-range number. */
function pickNearbyNumbers(n: number, min: number, max: number, count: number): number[] {
  const candidates = new Set<number>();
  for (const offset of [1, -1, 5, -5, 2, -2, 10, -10, 3, -3, 7, -7]) {
    if (candidates.size >= count) break;
    const candidate = n + offset;
    if (candidate >= min && candidate <= max && candidate !== n) candidates.add(candidate);
  }
  let fallback = min;
  while (candidates.size < count && fallback <= max) {
    if (fallback !== n) candidates.add(fallback);
    fallback++;
  }
  return Array.from(candidates).slice(0, count);
}

export default defineActivity({
  // The JSON import types `format` as string; defineActivity validates the manifest when it is defined.
  manifest: manifest as Definition["manifest"],
  strings: { en, fr },
  generate(tier, rng: Rng) {
    const [min, max] = RANGES[tier]!;
    // Tiers 1-3 always read; tiers 4-5 read or write (50/50).
    const direction = tier <= 3 ? "read" : rng() < 0.5 ? "read" : "write";
    const n = randInt(rng, min, max);
    const distractors = pickNearbyNumbers(n, min, max, 3);
    let options: Option[];
    let correct: string;
    if (direction === "read") {
      const numbers = shuffle(rng, [n, ...distractors]);
      options = numbers.map((num, i) => ({ id: `opt-${i}`, label: String(num) }));
      correct = `opt-${numbers.indexOf(n)}`;
    } else {
      const numerals = shuffle(rng, [toRoman(n), ...distractors.map(toRoman)]);
      options = numerals.map((label, i) => ({ id: `opt-${i}`, label }));
      correct = `opt-${numerals.indexOf(toRoman(n))}`;
    }
    return { direction, n, options, correctId: correct };
  },
  present(question: ActivityQuestion, t: Translate) {
    const n = question.n as number;
    const prompt =
      question.direction === "read" ? t("promptRead", { numeral: toRoman(n) }) : t("promptWrite", { n });
    return { prompt, options: question.options as Option[] };
  },
});
