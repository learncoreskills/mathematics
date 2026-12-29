import { defineActivity, randInt, type ActivityQuestion, type Rng } from "@learncoreskills/activity-kit";

import manifest from "./activity.json";
import en from "./strings.en.json";
import fr from "./strings.fr.json";

type Definition = Parameters<typeof defineActivity>[0];

const CONFIG: Record<number, { step: number; maxRange: number }> = {
  1: { step: 2, maxRange: 20 },
  2: { step: 2, maxRange: 50 },
  3: { step: 5, maxRange: 100 },
  4: { step: 10, maxRange: 200 },
};
const TIER5_STEPS = [2, 5, 10, 25, 50];

export default defineActivity({
  // The JSON import types `format` as string; defineActivity validates the manifest when it is defined.
  manifest: manifest as Definition["manifest"],
  strings: { en, fr },
  generate(tier, rng: Rng) {
    const { step, maxRange } =
      tier === 5 ? { step: TIER5_STEPS[randInt(rng, 0, TIER5_STEPS.length - 1)]!, maxRange: 500 } : CONFIG[tier]!;
    const start = randInt(rng, 0, (maxRange - step * 4) / step) * step;
    return {
      step,
      sequence: [start, start + step, start + step * 2],
      correctValue: start + step * 3,
    };
  },
  present(question: ActivityQuestion) {
    const sequence = question.sequence as number[];
    const step = question.step as number;
    const correct = question.correctValue as number;
    return {
      prompt: `${sequence[0]}, ${sequence[1]}, ${sequence[2]}`,
      // One spare tick either side of the 3 known terms + the unknown 4th.
      scene: {
        type: "number-line",
        min: Math.max(0, sequence[0]! - step),
        max: correct + step,
        step,
        marked: [...sequence],
        unknown: correct,
      } as never,
    };
  },
});
