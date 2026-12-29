import { defineWorldGame } from "../../../../shared/world-games/patternia.js";

import manifest from "./activity.json";
import en from "./strings.en.json";
import fr from "./strings.fr.json";

// Patternia, K: lines of animals march by; the child adds the next marchers and gives each line its dance.
export default defineWorldGame({
  manifest,
  label: { en: en.label, fr: fr.label },
  land: "K",
  spec: { world: "alg", family: "parade" },
  strings: { en, fr },
  hint: (_question, attempts) => `hint.${Math.min(attempts, 3)}`,
});
