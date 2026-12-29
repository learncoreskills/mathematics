import { defineActivity, randInt, type Rng } from "@learncoreskills/activity-kit";

import manifest from "./activity.json";
import en from "./strings.en.json";
import fr from "./strings.fr.json";

type Definition = Parameters<typeof defineActivity>[0];

type Operands = { operandA: number; operandB: number };

/** Tier 1: single-digit + single-digit, no carrying. Sum is always <= 9 by construction. */
function tier1(rng: Rng): Operands {
  const operandA = randInt(rng, 0, 9);
  const operandB = randInt(rng, 0, 9 - operandA);
  return { operandA, operandB };
}

/** Tier 2: single-digit + single-digit, with carrying. Sum is always >= 10 by construction. */
function tier2(rng: Rng): Operands {
  const operandA = randInt(rng, 1, 9);
  const operandB = randInt(rng, Math.max(1, 10 - operandA), 9);
  return { operandA, operandB };
}

/** Tier 3: two-digit + one-digit, no carrying. */
function tier3(rng: Rng): Operands {
  const operandB = randInt(rng, 0, 9);
  const onesA = randInt(rng, 0, 9 - operandB);
  const tensA = randInt(rng, 1, 9);
  return { operandA: tensA * 10 + onesA, operandB };
}

/** Forced-carry ones digits: onesA + onesB is always >= 10 by construction. */
function carryingOnes(rng: Rng): { onesA: number; onesB: number } {
  const onesB = randInt(rng, 1, 9);
  const onesA = randInt(rng, Math.max(0, 10 - onesB), 9);
  return { onesA, onesB };
}

/** Tier 4: two-digit + two-digit, with carrying. */
function tier4(rng: Rng): Operands {
  const { onesA, onesB } = carryingOnes(rng);
  const tensA = randInt(rng, 1, 9);
  const tensB = randInt(rng, 1, 9);
  return { operandA: tensA * 10 + onesA, operandB: tensB * 10 + onesB };
}

/** Tier 5: three-digit + two/three-digit, with carrying. */
function tier5(rng: Rng): Operands {
  const { onesA, onesB } = carryingOnes(rng);
  const tensA = randInt(rng, 0, 9);
  const hundredsA = randInt(rng, 1, 9);
  const operandA = hundredsA * 100 + tensA * 10 + onesA;
  const threeDigitB = rng() < 0.5;
  const tensB = randInt(rng, threeDigitB ? 0 : 1, 9);
  const hundredsB = threeDigitB ? randInt(rng, 1, 9) : 0;
  return { operandA, operandB: hundredsB * 100 + tensB * 10 + onesB };
}

const BY_TIER = [tier1, tier2, tier3, tier4, tier5];

export default defineActivity({
  // The JSON import types `format` as string; defineActivity validates the manifest when it is defined.
  manifest: manifest as Definition["manifest"],
  strings: { en, fr },
  generate(tier, rng) {
    const { operandA, operandB } = BY_TIER[tier - 1]!(rng);
    return { operandA, operandB, correctValue: operandA + operandB };
  },
  present(question) {
    return { prompt: `${String(question.operandA)} + ${String(question.operandB)}` };
  },
});
