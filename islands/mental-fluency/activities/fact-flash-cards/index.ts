import { defineWorldGame } from "../../../../shared/world-games/zoomia.js";

import manifest from "./activity.json";
import en from "./strings.en.json";
import fr from "./strings.fr.json";

// Zoomia, K: Zoom Flash. A lap of flash cards with sums and take-aways within 10; each answer drives the car further.
export default defineWorldGame({
  manifest,
  label: { en: en.label, fr: fr.label },
  land: "K",
  spec: { world: "fl", family: "zoomflash" },
  strings: { en, fr },
  hint: (_question, attempts) => `hint.${Math.min(attempts, 3)}`,
});
