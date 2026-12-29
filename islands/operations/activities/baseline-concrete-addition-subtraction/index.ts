import { defineActivity, randInt } from "@learncoreskills/activity-kit";

import manifest from "./activity.json";
import en from "./strings.en.json";
import fr from "./strings.fr.json";

type Definition = Parameters<typeof defineActivity>[0];

const OBJECT_EMOJI = ["🍎", "⭐", "🔵", "🚗", "🐳"];

export default defineActivity({
  // The JSON import types `format` as string; defineActivity validates the manifest when it is defined.
  manifest: manifest as Definition["manifest"],
  strings: { en, fr },
  generate(_tier, rng) {
    const isAddition = rng() < 0.5;
    // Subtraction keeps rightCount < leftCount: concrete objects cannot go negative.
    const leftCount = isAddition ? randInt(rng, 1, 5) : randInt(rng, 2, 10);
    const rightCount = isAddition ? randInt(rng, 1, 5) : randInt(rng, 1, leftCount - 1);
    const emoji = OBJECT_EMOJI[randInt(rng, 0, OBJECT_EMOJI.length - 1)]!;
    return {
      idPart: isAddition ? "add" : "sub",
      operator: isAddition ? "+" : "-",
      leftCount,
      rightCount,
      emoji,
      correctValue: isAddition ? leftCount + rightCount : leftCount - rightCount,
    };
  },
  present(question) {
    const emoji = question.emoji as string;
    const leftCount = question.leftCount as number;
    const rightCount = question.rightCount as number;
    const operator = question.operator as "+" | "-";
    return {
      prompt: `${emoji.repeat(leftCount)} ${operator} ${emoji.repeat(rightCount)}`,
      scene: {
        type: "counters",
        groups: [
          { emoji, count: leftCount },
          { emoji, count: rightCount },
        ],
        operator,
      },
    };
  },
});
