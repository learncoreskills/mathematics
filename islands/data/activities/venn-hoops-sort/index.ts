import { defineWorldGame } from "../../../../shared/world-games/chartlands.js";

import manifest from "./activity.json";
import en from "./strings.en.json";
import fr from "./strings.fr.json";

// Chartlands, G1: Hoop Lasso. Move two hoops over the still tokens so that tokens with both properties lie in the middle.
export default defineWorldGame({
  manifest,
  label: { en: en.label, fr: fr.label },
  land: "G1",
  spec: { world: "dat", family: "hooplasso" },
  strings: { en, fr },
  hint: (_question, attempts) => `hint.${Math.min(attempts, 3)}`,
});
