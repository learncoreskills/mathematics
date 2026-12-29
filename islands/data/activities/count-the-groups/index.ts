import { defineWorldGame } from "../../../../shared/world-games/chartlands.js";

import manifest from "./activity.json";
import en from "./strings.en.json";
import fr from "./strings.fr.json";

// Chartlands, K, Sorting Square: Pen Counters. The animals are sorted into pens; the child hangs a number tile on each
// pen and slides the pens into a line by size (shared/world-games/pens.ts).
export default defineWorldGame({
  manifest,
  label: { en: en.label, fr: fr.label },
  land: "K",
  spec: { world: "dat", family: "pens" },
  strings: { en, fr },
  hint: (question, attempts) => (attempts >= 3 && question["promptKey"] === "pensDown" ? "hint.3down" : `hint.${Math.min(attempts, 3)}`),
});
