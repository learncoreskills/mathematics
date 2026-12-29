import { defineActivity, randInt, type Rng, type Translate } from "@learncoreskills/activity-kit";

import manifest from "./activity.json";
import en from "./strings.en.json";
import fr from "./strings.fr.json";

type Definition = Parameters<typeof defineActivity>[0];

const MAX_BY_TIER = [5, 10, 20, 50, 100];

/** Plausible neighbours of n within 1..max (n excluded). */
function nearbyNumbers(n: number, max: number): number[] {
  const seen = new Set<number>();
  const result: number[] = [];
  for (const c of [n - 1, n + 1, n + 2, n - 2, n + 3, n - 3]) {
    if (c >= 1 && c <= max && c !== n && !seen.has(c)) {
      seen.add(c);
      result.push(c);
    }
  }
  return result;
}

/** Takes preferred distractors first, then the smallest unused numbers, until `count` are found. */
function fillDistractors(preferred: number[], exclude: Set<number>, max: number, count: number): number[] {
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

/** English suffix class of n (the French strings map each class to "er"/"e"). */
function suffixKey(n: number): string {
  const mod100 = n % 100;
  if (mod100 >= 11 && mod100 <= 13) return "suffix.th";
  switch (n % 10) {
    case 1:
      return "suffix.st";
    case 2:
      return "suffix.nd";
    case 3:
      return "suffix.rd";
    default:
      return "suffix.th";
  }
}

function ordinal(t: Translate, n: number): string {
  return t("ordinal", { n, suffix: t(suffixKey(n)) });
}

function shuffled(items: number[], rng: Rng): number[] {
  const result = items.slice();
  for (let i = result.length - 1; i > 0; i--) {
    const j = randInt(rng, 0, i);
    const temp = result[i]!;
    result[i] = result[j]!;
    result[j] = temp;
  }
  return result;
}

export default defineActivity({
  // The JSON import types `format` as string; defineActivity validates the manifest when it is defined.
  manifest: manifest as Definition["manifest"],
  strings: { en, fr },
  generate(tier, rng) {
    const max = MAX_BY_TIER[tier - 1]!;
    const kind = rng() < 0.5 ? "number-to-word" : "word-to-number";
    const n = randInt(rng, 1, max);
    const distractors = fillDistractors(nearbyNumbers(n, max), new Set([n]), max, 3);
    // The legacy shuffle is reproduced here (not the base's), so optionIds is not set.
    const values = shuffled([n, ...distractors], rng);
    return { kind, n, values, correctId: `opt-${values.indexOf(n)}` };
  },
  present(question, t) {
    const n = question.n as number;
    const values = question.values as number[];
    const wordMode = question.kind === "number-to-word";
    return {
      prompt: wordMode ? t("numberToWord", { n }) : t("wordToNumber", { ordinal: ordinal(t, n) }),
      options: values.map((v, i) => ({ id: `opt-${i}`, label: wordMode ? ordinal(t, v) : String(v) })),
    };
  },
});
