import { defineActivity, randInt } from "@learncoreskills/activity-kit";

import manifest from "./activity.json";
import en from "./strings.en.json";
import fr from "./strings.fr.json";

type Definition = Parameters<typeof defineActivity>[0];

const SHAPES = [
  { name: "circle", emoji: "🔵" },
  { name: "square", emoji: "🟥" },
  { name: "triangle", emoji: "🔺" },
  { name: "rectangle", emoji: "▭" },
];

const EMOJI: Record<string, string> = Object.fromEntries(SHAPES.map((s) => [s.name, s.emoji]));

export default defineActivity({
  // The JSON import types `format` as string; defineActivity validates the manifest when it is defined.
  manifest: manifest as Definition["manifest"],
  strings: { en, fr },
  generate(_tier, rng) {
    const correct = SHAPES[randInt(rng, 0, SHAPES.length - 1)]!;
    // The base shuffles optionIds with the same Fisher-Yates stream the legacy plugin used.
    return {
      shape: correct.name,
      optionIds: SHAPES.map((s) => `shape-${s.name}`),
      correctId: `shape-${correct.name}`,
    };
  },
  present(question, t) {
    return {
      prompt: t("prompt", { emoji: EMOJI[question.shape as string]! }),
      options: question.optionIds!.map((id) => ({ id, label: t(`shape.${id.slice("shape-".length)}`) })),
    };
  },
});
