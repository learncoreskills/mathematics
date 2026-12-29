import { defineWorldGame } from "../../../../shared/world-games/numeria.js";

import manifest from "./activity.json";
import en from "./strings.en.json";
import fr from "./strings.fr.json";

// Numeria, K: marbles jump out of a bag one by one and the child counts back from the number at the start.
export default defineWorldGame({
  manifest,
  label: { en: en.label, fr: fr.label },
  land: "K",
  spec: { world: "ns", family: "marblebag" },
  strings: { en, fr },
  hint: (_question, attempts) => `hint.${String(Math.min(3, attempts))}`,
});
