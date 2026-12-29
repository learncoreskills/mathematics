import { defineWorldGame } from "../../../../shared/world-games/numeria.js";

import manifest from "./activity.json";
import en from "./strings.en.json";
import fr from "./strings.fr.json";

// Numeria, K: put number plates on the houses just before and just after the numbered house.
export default defineWorldGame({
  manifest,
  label: { en: en.label, fr: fr.label },
  land: "K",
  spec: { world: "ns", family: "nextdoor" },
  strings: { en, fr },
  hint: (_question, attempts) => `hint.${String(Math.min(3, attempts))}`,
});
