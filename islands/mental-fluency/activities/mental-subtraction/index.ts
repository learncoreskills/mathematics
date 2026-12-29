import { defineActivity, randInt, type Rng } from "@learncoreskills/activity-kit";

import manifest from "./activity.json";
import en from "./strings.en.json";
import fr from "./strings.fr.json";

type Definition = Parameters<typeof defineActivity>[0];

type Parts = { correctValue: number; subtrahend: number };

/** Tier 1: single-digit - single-digit, no borrowing. */
function tier1(rng: Rng): Parts {
  const correctValue = randInt(rng, 0, 9);
  const subtrahend = randInt(rng, 0, 9 - correctValue);
  return { correctValue, subtrahend };
}

/** Tier 2: single-digit - single-digit, with borrowing (minuend >= 10). */
function tier2(rng: Rng): Parts {
  const correctValue = randInt(rng, 1, 9);
  const subtrahend = randInt(rng, Math.max(1, 10 - correctValue), 9);
  return { correctValue, subtrahend };
}

/** Tier 3: two-digit - one-digit, no borrowing. */
function tier3(rng: Rng): Parts {
  const subtrahend = randInt(rng, 0, 9);
  const onesDiff = randInt(rng, 0, 9 - subtrahend);
  const tensDiff = randInt(rng, 1, 9);
  return { correctValue: tensDiff * 10 + onesDiff, subtrahend };
}

/** Forced-borrow ones digits: onesDiff + onesSubtrahend is always >= 10. */
function borrowingOnes(rng: Rng): { onesDiff: number; onesSubtrahend: number } {
  const onesSubtrahend = randInt(rng, 1, 9);
  const onesDiff = randInt(rng, Math.max(0, 10 - onesSubtrahend), 9);
  return { onesDiff, onesSubtrahend };
}

/** Tier 4: two-digit - two-digit, with borrowing. */
function tier4(rng: Rng): Parts {
  const { onesDiff, onesSubtrahend } = borrowingOnes(rng);
  const tensDiff = randInt(rng, 1, 9);
  const tensSubtrahend = randInt(rng, 1, 9);
  return { correctValue: tensDiff * 10 + onesDiff, subtrahend: tensSubtrahend * 10 + onesSubtrahend };
}

/** Tier 5: three-digit - two/three-digit, with borrowing. */
function tier5(rng: Rng): Parts {
  const { onesDiff, onesSubtrahend } = borrowingOnes(rng);
  const tensDiff = randInt(rng, 0, 9);
  const hundredsDiff = randInt(rng, 1, 9);
  const correctValue = hundredsDiff * 100 + tensDiff * 10 + onesDiff;
  const threeDigit = rng() < 0.5;
  const tensSubtrahend = randInt(rng, threeDigit ? 0 : 1, 9);
  const hundredsSubtrahend = threeDigit ? randInt(rng, 1, 9) : 0;
  return { correctValue, subtrahend: hundredsSubtrahend * 100 + tensSubtrahend * 10 + onesSubtrahend };
}

const BY_TIER = [tier1, tier2, tier3, tier4, tier5];

export default defineActivity({
  // The JSON import types `format` as string; defineActivity validates the manifest when it is defined.
  manifest: manifest as Definition["manifest"],
  strings: { en, fr },
  generate(tier, rng) {
    const { correctValue, subtrahend } = BY_TIER[tier - 1]!(rng);
    return { minuend: subtrahend + correctValue, subtrahend, correctValue };
  },
  present(question) {
    return { prompt: `${String(question.minuend)} - ${String(question.subtrahend)}` };
  },
});
