import { defineWorldGame } from "../../../../shared/world-games/puzzleton.js";

import manifest from "./activity.json";
import en from "./strings.en.json";
import fr from "./strings.fr.json";

// Puzzleton, K: a bridge has fallen; the child sees why and builds it another way.
export default defineWorldGame({
  manifest,
  label: { en: en.label, fr: fr.label },
  land: "K",
  spec: { world: "psr", family: "bridge" },
  strings: { en, fr },
  hint: (question, attempts) => `hint.${(question["payload"] as { case: string }).case}.${String(Math.min(attempts, 3))}`,
  wrongReason: (question, answer) => {
    const tag = (question["misconception"] as Record<string, string>)[answer];
    // With no river spots, a join can only be avoided by using one plank.
    return tag === "air" && (question["payload"] as { case: string }).case === "reach" ? "reason.airReach" : undefined;
  },
});
