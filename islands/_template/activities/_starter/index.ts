import { defineActivity, randInt } from "@learncoreskills/activity-kit";

import manifest from "./activity.json";
import en from "./strings.en.json";
import fr from "./strings.fr.json";

type Definition = Parameters<typeof defineActivity>[0];

export default defineActivity({
  // The JSON import types `format` as string; defineActivity validates the manifest when it is defined.
  manifest: manifest as Definition["manifest"],
  strings: { en, fr },
  generate(_tier, rng) {
    const operandA = randInt(rng, 0, 9);
    const operandB = randInt(rng, 0, 9 - operandA);
    return { operandA, operandB, correctValue: operandA + operandB };
  },
  present(question) {
    return { prompt: `${String(question.operandA)} + ${String(question.operandB)}` };
  },
});
