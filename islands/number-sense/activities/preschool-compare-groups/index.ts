import { defineWorldGame } from "../../../../shared/world-games/numeria.js";

import manifest from "./activity.json";
import en from "./strings.en.json";
import fr from "./strings.fr.json";

// Numeria, K: Pair Them Up. Join one of each until a group runs out, then say which has more, fewer or the same.
export default defineWorldGame({
  manifest,
  label: { en: en.label, fr: fr.label },
  land: "K",
  spec: { world: "ns", family: "pairup" },
  strings: { en, fr },
  // First look at the lines, then what a leftover means for this question, then the case with no leftover.
  hint: (question, attempts) => {
    if (attempts < 2) return "hint.1";
    if (attempts > 2) return "hint.3";
    return String(question["promptKey"]).startsWith("pairup.fewer") ? "hint.2.fewer" : "hint.2.more";
  },
});
