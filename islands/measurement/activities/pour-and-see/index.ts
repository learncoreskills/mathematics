import { defineWorldGame } from "../../../../shared/world-games/metrovia.js";

import manifest from "./activity.json";
import en from "./strings.en.json";
import fr from "./strings.fr.json";

// Metrovia, K: Tip the Jug. Pour a full container into an empty one and read what the water does to compare capacities.
export default defineWorldGame({
  manifest,
  label: { en: en.label, fr: fr.label },
  land: "K",
  spec: { world: "mea", family: "tipjug" },
  strings: { en, fr },
  hint: (_question, attempts) => `hint.${Math.min(attempts, 3)}`,
});
