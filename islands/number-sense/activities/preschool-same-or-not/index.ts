import { defineWorldGame } from "../../../../shared/world-games/numeria.js";

import manifest from "./activity.json";
import en from "./strings.en.json";
import fr from "./strings.fr.json";

// Numeria, K: Make It Fair. Add or take away treats on one friend's plate until both friends have the same.
export default defineWorldGame({
  manifest,
  label: { en: en.label, fr: fr.label },
  land: "K",
  spec: { world: "ns", family: "makefair" },
  strings: { en, fr },
  // First compare, then count with marks, then what to aim for.
  hint: (_question, attempts) => `hint.${String(Math.min(Math.max(attempts, 1), 3))}`,
});
