import { defineActivity, randInt } from "@learncoreskills/activity-kit";

import manifest from "./activity.json";
import en from "./strings.en.json";
import fr from "./strings.fr.json";

type Definition = Parameters<typeof defineActivity>[0];

const KINDS = {
  "day-order": { count: 4, competencyId: "math.time.baseline-day-order" },
  "days-of-week": { count: 7, competencyId: "math.time.baseline-days-of-week" },
} as const;

export default defineActivity({
  // The JSON import types `format` as string; defineActivity validates the manifest when it is defined.
  manifest: manifest as Definition["manifest"],
  strings: { en, fr },
  generate(_tier, rng) {
    const kind = rng() < 0.5 ? "day-order" : "days-of-week";
    const { count, competencyId } = KINDS[kind];
    const i = randInt(rng, 0, count - 1);
    let j = randInt(rng, 0, count - 1);
    while (j === i) j = randInt(rng, 0, count - 1);
    // No optionIds: the legacy plugin never shuffled, option "a" is always the first one drawn.
    return { idPart: kind, competencyId, kind, i, j, correctId: i < j ? "a" : "b" };
  },
  present(question, t) {
    const kind = question.kind as string;
    return {
      prompt: t(`prompt.${kind}`),
      options: [
        { id: "a", label: t(`${kind}.${String(question.i)}`) },
        { id: "b", label: t(`${kind}.${String(question.j)}`) },
      ],
    };
  },
});
