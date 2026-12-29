import { defineActivity, randInt } from "@learncoreskills/activity-kit";

import manifest from "./activity.json";
import en from "./strings.en.json";
import fr from "./strings.fr.json";

type Definition = Parameters<typeof defineActivity>[0];

const ATTRIBUTES = ["length", "weight", "capacity"];
const OBJECT_COUNT = 4;

export default defineActivity({
  // The JSON import types `format` as string; defineActivity validates the manifest when it is defined.
  manifest: manifest as Definition["manifest"],
  strings: { en, fr },
  generate(_tier, rng) {
    const attribute = ATTRIBUTES[randInt(rng, 0, ATTRIBUTES.length - 1)]!;
    const a = randInt(rng, 0, OBJECT_COUNT - 1);
    let b = randInt(rng, 0, OBJECT_COUNT - 1);
    while (b === a) b = randInt(rng, 0, OBJECT_COUNT - 1);
    const correctIsA = rng() < 0.5;
    // No optionIds: the legacy plugin never shuffled, option "a" always comes first.
    return { idPart: attribute, attribute, a, b, correctId: correctIsA ? "a" : "b" };
  },
  present(question, t) {
    const attribute = question.attribute as string;
    return {
      prompt: t(`prompt.${attribute}`),
      options: [
        { id: "a", label: t(`${attribute}.${String(question.a)}`) },
        { id: "b", label: t(`${attribute}.${String(question.b)}`) },
      ],
    };
  },
});
