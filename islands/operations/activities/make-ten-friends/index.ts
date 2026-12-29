import { defineWorldGame } from "../../../../shared/world-games/operon.js";

import manifest from "./activity.json";
import en from "./strings.en.json";
import fr from "./strings.fr.json";

// Operon Isles, K: Fill the Ferry. The child calls exactly the friends that make 10 with those already aboard.
export default defineWorldGame({
  manifest,
  label: { en: en.label, fr: fr.label },
  land: "K",
  spec: { world: "op", family: "ferry" },
  strings: { en, fr },
  hint: (question, attempts) => `hint.${String(question["promptKey"]).replace("ferry.", "")}.${String(Math.min(attempts, 3))}`,
});
