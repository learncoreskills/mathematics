import { defineWorldGame } from "../../../../shared/world-games/metrovia.js";

import manifest from "./activity.json";
import en from "./strings.en.json";
import fr from "./strings.fr.json";

// Metrovia, K: give each thirsty animal the cup that holds the right amount (compare capacities).
export default defineWorldGame({
  manifest,
  label: { en: en.label, fr: fr.label },
  land: "K",
  spec: { world: "mea", family: "cupmatch" },
  strings: { en, fr },
  hint: (_q, attempts) => `hint.${Math.min(attempts, 3)}`,
});
