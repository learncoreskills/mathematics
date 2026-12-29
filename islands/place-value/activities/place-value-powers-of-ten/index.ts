import { defineActivity, randInt, type ActivityQuestion, type Rng } from "@learncoreskills/activity-kit";

import manifest from "./activity.json";
import en from "./strings.en.json";
import fr from "./strings.fr.json";

type Definition = Parameters<typeof defineActivity>[0];

const MAGNITUDES = [1, 10, 100, 1000];
const FIXED: Record<number, { magnitude: number; min: number; max: number }> = {
  1: { magnitude: 1, min: 1, max: 99 },
  2: { magnitude: 10, min: 10, max: 999 },
  3: { magnitude: 100, min: 100, max: 9999 },
  4: { magnitude: 1000, min: 1000, max: 99999 },
};

export default defineActivity({
  // The JSON import types `format` as string; defineActivity validates the manifest when it is defined.
  manifest: manifest as Definition["manifest"],
  strings: { en, fr },
  generate(tier, rng: Rng) {
    let operand: number;
    let magnitude: number;
    if (tier === 5) {
      magnitude = MAGNITUDES[randInt(rng, 0, MAGNITUDES.length - 1)]!;
      operand = randInt(rng, magnitude, 999999);
    } else {
      const cfg = FIXED[tier]!;
      magnitude = cfg.magnitude;
      operand = randInt(rng, cfg.min, cfg.max);
    }
    const operator = rng() < 0.5 ? "+" : "-";
    return {
      operand,
      magnitude,
      operator,
      correctValue: operator === "+" ? operand + magnitude : operand - magnitude,
    };
  },
  present(question: ActivityQuestion) {
    return { prompt: `${question.operand} ${question.operator} ${question.magnitude}` };
  },
});
