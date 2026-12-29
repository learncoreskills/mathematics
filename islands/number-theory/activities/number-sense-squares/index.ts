import { defineActivity, randInt } from "@learncoreskills/activity-kit";

import manifest from "./activity.json";
import en from "./strings.en.json";
import fr from "./strings.fr.json";

type Definition = Parameters<typeof defineActivity>[0];

interface RecognizeRange {
  baseMin: number;
  baseMax: number;
  numberMin: number;
  numberMax: number;
}

const RECOGNIZE_RANGES: Record<number, RecognizeRange> = {
  1: { baseMin: 1, baseMax: 5, numberMin: 1, numberMax: 25 },
  2: { baseMin: 1, baseMax: 8, numberMin: 1, numberMax: 64 },
  3: { baseMin: 1, baseMax: 12, numberMin: 1, numberMax: 144 },
};

const RECALL_MAX: Record<number, number> = { 4: 8, 5: 12 };

export default defineActivity({
  // The JSON import types `format` as string; defineActivity validates the manifest when it is defined.
  manifest: manifest as Definition["manifest"],
  strings: { en, fr },
  generate(tier, rng) {
    if (tier >= 4) {
      const n = randInt(rng, 1, RECALL_MAX[tier]!);
      return { kind: "recall", n, correctValue: n * n };
    }
    const { baseMin, baseMax, numberMin, numberMax } = RECOGNIZE_RANGES[tier]!;
    const forceSquare = rng() < 0.5;
    const n = forceSquare ? randInt(rng, baseMin, baseMax) ** 2 : randInt(rng, numberMin, numberMax);
    // No optionIds: the legacy options (Yes / No) were never shuffled.
    return { kind: "recognize", n, correctId: Number.isInteger(Math.sqrt(n)) ? "yes" : "no" };
  },
  check(question, answer) {
    return question.kind === "recall" ? answer === question.correctValue : answer === question.correctId;
  },
  present(question, t) {
    if (question.kind === "recall") {
      const n = question.n as number;
      return { kind: "equation", prompt: `${String(n)} × ${String(n)}`, correctAnswer: question.correctValue as number };
    }
    return {
      prompt: t("recognize", { n: question.n as number }),
      options: [
        { id: "yes", label: t("yes") },
        { id: "no", label: t("no") },
      ],
    };
  },
});
