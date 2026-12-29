import { defineWorldGame } from "../../../../shared/world-games/metrovia.js";

import manifest from "./activity.json";
import en from "./strings.en.json";
import fr from "./strings.fr.json";

// Metrovia, K: drop harbour loads on a spring pad, compare each with a brick, and send it to its crate.
export default defineWorldGame({
  manifest,
  label: { en: en.label, fr: fr.label },
  land: "K",
  spec: { world: "mea", family: "springpads" },
  strings: { en, fr },
  hint: (_q, attempts) => `hint.${Math.min(attempts, 3)}`,
});
