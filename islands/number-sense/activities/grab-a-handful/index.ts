import { defineWorldGame } from "../../../../shared/world-games/numeria.js";

import manifest from "./activity.json";
import en from "./strings.en.json";
import fr from "./strings.fr.json";

// Numeria, K: Picnic Plates. Share acorns from one pile until every plate holds exactly the number on its card.
export default defineWorldGame({
  manifest,
  label: { en: en.label, fr: fr.label },
  land: "K",
  spec: { world: "ns", family: "picnic" },
  strings: { en, fr },
  // First read one card, then count one by one, then when to stop.
  hint: (_question, attempts) => `hint.${String(Math.min(Math.max(attempts, 1), 3))}`,
});
