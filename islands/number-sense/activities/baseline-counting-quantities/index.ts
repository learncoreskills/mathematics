import { defineActivity, randInt, type Rng } from "@learncoreskills/activity-kit";
import type { GenericScene as Scene } from "@learncoreskills/plugin-engine";

import manifest from "./activity.json";
import en from "./strings.en.json";
import fr from "./strings.fr.json";

type Definition = Parameters<typeof defineActivity>[0];

const OBJECT_EMOJI = ["🍎", "⭐", "🔵", "🚗", "🐳"];
/** How long a subitizing ten-frame stays visible: long enough to see, too short to count one by one. */
const SUBITIZING_FLASH_MS = 1500;

const COMPETENCY = {
  counting: "math.number-sense.baseline-counting",
  subitizing: "math.number-sense.baseline-subitizing",
  digit: "math.number-sense.baseline-digits",
  "compare-groups": "math.comparing-ordering.baseline-groups",
} as const;

const pickEmoji = (rng: Rng): string => OBJECT_EMOJI[randInt(rng, 0, OBJECT_EMOJI.length - 1)]!;

export default defineActivity({
  // The JSON import types `format` as string; defineActivity validates the manifest when it is defined.
  manifest: manifest as Definition["manifest"],
  strings: { en, fr },
  generate(_tier, rng) {
    const kind = (["counting", "subitizing", "digit", "compare-groups"] as const)[randInt(rng, 0, 3)]!;
    const base = { idPart: kind, kind, competencyId: COMPETENCY[kind] };
    if (kind === "counting") {
      const count = randInt(rng, 1, 20);
      return { ...base, count, emoji: pickEmoji(rng), correctValue: count };
    }
    if (kind === "subitizing") {
      const count = randInt(rng, 1, 5);
      return { ...base, count, emoji: pickEmoji(rng), correctValue: count };
    }
    if (kind === "digit") {
      const count = randInt(rng, 0, 9);
      const emoji = pickEmoji(rng);
      const distractors = new Set<number>();
      while (distractors.size < 3) {
        const candidate = randInt(rng, 0, 9);
        if (candidate !== count) distractors.add(candidate);
      }
      // The base shuffles optionIds with the same Fisher-Yates stream the legacy plugin used.
      const digits = [count, ...distractors];
      return { ...base, count, emoji, optionIds: digits.map((d) => `digit-${String(d)}`), correctId: `digit-${String(count)}` };
    }
    const leftCount = randInt(rng, 1, 10);
    let rightCount = randInt(rng, 1, 10);
    while (rightCount === leftCount) rightCount = randInt(rng, 1, 10);
    const leftEmoji = pickEmoji(rng);
    const rightEmoji = pickEmoji(rng);
    return { ...base, leftCount, rightCount, leftEmoji, rightEmoji, correctId: leftCount > rightCount ? "left" : "right" };
  },
  check(question, answer) {
    return question.kind === "counting" || question.kind === "subitizing" ? answer === question.correctValue : answer === question.correctId;
  },
  present(question, t) {
    const kind = question.kind as string;
    if (kind === "counting" || kind === "subitizing") {
      const count = question.count as number;
      const emoji = question.emoji as string;
      const scene: Scene =
        kind === "counting"
          ? { type: "counters", groups: [{ emoji, count }] }
          : { type: "ten-frame", filled: count, emoji, flashMs: SUBITIZING_FLASH_MS };
      return { kind: "equation", prompt: emoji.repeat(count), scene, correctAnswer: count };
    }
    if (kind === "digit") {
      const count = question.count as number;
      const emoji = question.emoji as string;
      return {
        prompt: t("digit.prompt", { emoji: emoji.repeat(count) }),
        options: question.optionIds!.map((id) => ({ id, label: id.slice("digit-".length) })),
        scene: { type: "counters", groups: [{ emoji, count }], caption: t("digit.caption") },
      };
    }
    const leftCount = question.leftCount as number;
    const rightCount = question.rightCount as number;
    const leftEmoji = question.leftEmoji as string;
    const rightEmoji = question.rightEmoji as string;
    return {
      prompt: t("compare.prompt", { left: leftEmoji.repeat(leftCount), right: rightEmoji.repeat(rightCount) }),
      options: [
        { id: "left", label: t("compare.left") },
        { id: "right", label: t("compare.right") },
      ],
      scene: {
        type: "counters",
        groups: [
          { emoji: leftEmoji, count: leftCount },
          { emoji: rightEmoji, count: rightCount },
        ],
        operator: "vs",
        caption: t("compare.caption"),
      },
    };
  },
});
