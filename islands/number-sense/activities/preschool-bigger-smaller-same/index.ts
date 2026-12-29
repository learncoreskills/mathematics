import { defineWorldGame } from "../../../../shared/world-games/numeria.js";

import manifest from "./activity.json";
import en from "./strings.en.json";
import fr from "./strings.fr.json";

// Numeria, K: crocodiles sit between numerals; the child turns each mouth toward the bigger one, or fills the numeral.
export default defineWorldGame({
  manifest,
  label: { en: en.label, fr: fr.label },
  land: "K",
  spec: { world: "ns", family: "crocmouth" },
  strings: { en, fr },
  hint: (_question, attempts) => `hint.${String(Math.min(3, attempts))}`,
});
