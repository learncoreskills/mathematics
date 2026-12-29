import { defineActivity, randInt, type Rng } from "@learncoreskills/activity-kit";

import manifest from "./activity.json";
import en from "./strings.en.json";
import fr from "./strings.fr.json";

type Definition = Parameters<typeof defineActivity>[0];

const MAX_BY_TIER = [2, 5, 10, 12];

export default defineActivity({
  // The JSON import types `format` as string; defineActivity validates the manifest when it is defined.
  manifest: manifest as Definition["manifest"],
  strings: { en, fr },
  generate(tier, rng: Rng) {
    // Tiers 1-4: both factors in [0, max]. Tier 5: factorA 11-20, factorB 0-9.
    const [factorA, factorB] =
      tier === 5
        ? [randInt(rng, 11, 20), randInt(rng, 0, 9)]
        : [randInt(rng, 0, MAX_BY_TIER[tier - 1]!), randInt(rng, 0, MAX_BY_TIER[tier - 1]!)];
    return { factorA: factorA!, factorB: factorB!, correctValue: factorA! * factorB! };
  },
  present(question) {
    return { prompt: `${String(question.factorA)} × ${String(question.factorB)}` };
  },
});
