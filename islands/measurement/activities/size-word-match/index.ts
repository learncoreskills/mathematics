import { defineWorldGame } from "../../../../shared/world-games/metrovia.js";

import manifest from "./activity.json";
import en from "./strings.en.json";
import fr from "./strings.fr.json";

// Metrovia, K: word wagons at the harbour. The child puts each size word on the thing it describes on its wagon.
export default defineWorldGame({
  manifest,
  label: { en: en.label, fr: fr.label },
  land: "K",
  spec: { world: "mea", family: "wordwagons" },
  strings: { en, fr },
  hint: (_q, attempts) => `hint.${Math.min(attempts, 3)}`,
});
