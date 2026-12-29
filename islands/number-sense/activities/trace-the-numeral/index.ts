import { defineWorldGame } from "../../../../shared/world-games/numeria.js";

import manifest from "./activity.json";
import en from "./strings.en.json";
import fr from "./strings.fr.json";

// Numeria, K: the child writes numerals on stepping stones: traced, then from the shape, then from a counted amount.
export default defineWorldGame({
  manifest,
  label: { en: en.label, fr: fr.label },
  land: "K",
  spec: { world: "ns", family: "numtrace" },
  strings: { en, fr },
  hint: (_question, attempts) => `hint.${String(Math.min(3, attempts))}`,
});
