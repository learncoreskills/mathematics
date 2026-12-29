import { defineWorldGame } from "../../../../shared/world-games/operon.js";

import manifest from "./activity.json";
import en from "./strings.en.json";
import fr from "./strings.fr.json";

// Operon Isles, K: Sketch in the Sand. The child draws each story with dots and crosses, then says how many there are.
export default defineWorldGame({
  manifest,
  label: { en: en.label, fr: fr.label },
  land: "K",
  spec: { world: "op", family: "sketch" },
  strings: { en, fr },
  // With the start already drawn (tier 1), the first hint is about what happens next.
  hint: (question, attempts) => {
    const { prefilled } = question["payload"] as { prefilled: number };
    if (attempts === 1) return prefilled > 0 ? "hint.1.drawn" : "hint.1";
    return attempts === 2 ? "hint.2" : "hint.3";
  },
});
