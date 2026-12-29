import { defineActivity, randInt } from "@learncoreskills/activity-kit";

import manifest from "./activity.json";
import en from "./strings.en.json";
import fr from "./strings.fr.json";

type Definition = Parameters<typeof defineActivity>[0];

const MAX_BY_TIER: Record<number, number> = { 1: 100, 2: 1_000, 3: 10_000, 4: 1_000_000 };

export default defineActivity({
  // The JSON import types `format` as string; defineActivity validates the manifest when it is defined.
  manifest: manifest as Definition["manifest"],
  strings: { en, fr },
  generate(tier, rng) {
    const max = MAX_BY_TIER[tier]!;
    const kind = randInt(rng, 0, 2);
    if (kind === 0) return { kind: "next", correctValue: randInt(rng, 0, max - 1) + 1 };
    if (kind === 1) return { kind: "previous", correctValue: randInt(rng, 1, max) - 1 };
    const a = randInt(rng, 0, max);
    let b = randInt(rng, 0, max);
    while (b === a) b = randInt(rng, 0, max);
    // No optionIds: the legacy options were never shuffled.
    return { kind: "compare", a, b, correctId: a > b ? "a" : "b" };
  },
  check(question, answer) {
    return question.kind === "compare" ? answer === question.correctId : answer === question.correctValue;
  },
  present(question, t) {
    if (question.kind === "compare") {
      return {
        prompt: t("bigger"),
        options: [
          { id: "a", label: String(question.a) },
          { id: "b", label: String(question.b) },
        ],
      };
    }
    const answer = question.correctValue as number;
    const prompt = question.kind === "next" ? `${String(answer - 1)} + 1` : `${String(answer + 1)} - 1`;
    return { kind: "equation", prompt, correctAnswer: answer };
  },
});
