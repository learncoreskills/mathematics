import { defineActivity, randInt, type Rng } from "@learncoreskills/activity-kit";

import manifest from "./activity.json";
import en from "./strings.en.json";
import fr from "./strings.fr.json";

type Definition = Parameters<typeof defineActivity>[0];
type Range = readonly [number, number];
type Context = "temperature" | "debt";

function position(rng: Rng, range: Range) {
  const n = randInt(rng, range[0], range[1]);
  const direction = rng() < 0.5 ? "after" : "before";
  return { kind: "position", correctValue: direction === "after" ? n + 1 : n - 1 };
}

function compare(rng: Rng, context: Context, range: Range) {
  const a = randInt(rng, range[0], range[1]);
  let b = randInt(rng, range[0], range[1]);
  while (b === a) b = randInt(rng, range[0], range[1]);
  // No optionIds: the legacy options were never shuffled.
  return { kind: "compare", context, a, b, correctId: a < b ? "a" : "b" };
}

export default defineActivity({
  // The JSON import types `format` as string; defineActivity validates the manifest when it is defined.
  manifest: manifest as Definition["manifest"],
  strings: { en, fr },
  generate(tier, rng) {
    if (tier === 1) return position(rng, [-10, 10]);
    if (tier === 2) return position(rng, [-20, 20]);
    if (tier === 3) return compare(rng, "temperature", [-20, 20]);
    if (tier === 4) return compare(rng, "debt", [-50, -1]);
    if (rng() < 0.5) return position(rng, [-100, 100]);
    const context: Context = rng() < 0.5 ? "temperature" : "debt";
    return compare(rng, context, context === "debt" ? [-50, -1] : [-100, 100]);
  },
  check(question, answer) {
    return question.kind === "compare" ? answer === question.correctId : answer === question.correctValue;
  },
  present(question, t) {
    if (question.kind === "position") {
      const answer = question.correctValue as number;
      return { kind: "equation", prompt: `${String(answer - 1)} + 1`, correctAnswer: answer };
    }
    const context = question.context as Context;
    const a = question.a as number;
    const b = question.b as number;
    const shown = (value: number) => (context === "temperature" ? value : Math.abs(value));
    return {
      prompt: t(context, { a: shown(a), b: shown(b) }),
      options: [
        { id: "a", label: t(`label.${context}`, { n: shown(a) }) },
        { id: "b", label: t(`label.${context}`, { n: shown(b) }) },
      ],
    };
  },
});
