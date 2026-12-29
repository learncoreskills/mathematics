import { defineWorldGame } from "../../../../shared/world-games/metrovia.js";

import manifest from "./activity.json";
import en from "./strings.en.json";
import fr from "./strings.fr.json";

// Metrovia, K: fit the right thing into the gap of a line ordered by length, capacity or weight.
export default defineWorldGame({
  manifest,
  label: { en: en.label, fr: fr.label },
  land: "K",
  spec: { world: "mea", family: "fitmiddle" },
  strings: { en, fr },
  hint: (_q, attempts) => `hint.${Math.min(attempts, 3)}`,
});
