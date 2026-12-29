import { defineActivity, randInt, type Rng } from "@learncoreskills/activity-kit";

import manifest from "./activity.json";
import en from "./strings.en.json";
import fr from "./strings.fr.json";

type Definition = Parameters<typeof defineActivity>[0];

/** Tiers 1-4: divisor in [1, max], quotient in [0, max]; dividend is their product, so it is always exact. */
function symmetric(rng: Rng, max: number): { divisor: number; correctValue: number } {
  const divisor = randInt(rng, 1, max);
  const correctValue = randInt(rng, 0, max);
  return { divisor, correctValue };
}

/** Tier 5: single-digit divisor (1-9), two-digit quotient (11-20). */
function tier5(rng: Rng): { divisor: number; correctValue: number } {
  const divisor = randInt(rng, 1, 9);
  const correctValue = randInt(rng, 11, 20);
  return { divisor, correctValue };
}

const MAX_BY_TIER = [2, 5, 10, 12];

export default defineActivity({
  // The JSON import types `format` as string; defineActivity validates the manifest when it is defined.
  manifest: manifest as Definition["manifest"],
  strings: { en, fr },
  generate(tier, rng) {
    const { divisor, correctValue } = tier === 5 ? tier5(rng) : symmetric(rng, MAX_BY_TIER[tier - 1]!);
    return { dividend: divisor * correctValue, divisor, correctValue };
  },
  present(question) {
    return { prompt: `${String(question.dividend)} ÷ ${String(question.divisor)}` };
  },
});
