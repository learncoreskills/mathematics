import { defineWorldGame } from "../../../../shared/world-games/chartlands.js";

import manifest from "./activity.json";
import en from "./strings.en.json";
import fr from "./strings.fr.json";

// Chartlands, K, Sorting Square: a heap of toys and bins that each show ONE look (a colour, a shape or a size).
// The child sorts the toys by that look only, ignoring the others (shared/world-games/toybins.ts).
export default defineWorldGame({
  manifest,
  label: { en: en.label, fr: fr.label },
  land: "K",
  spec: { world: "dat", family: "toybins" },
  strings: { en, fr },
  hint: (_question, attempts) => `hint.${Math.min(attempts, 3)}`,
});
