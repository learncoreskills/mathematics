import { defineWorldGame } from "../../../../shared/world-games/primoria.js";

import manifest from "./activity.json";
import en from "./strings.en.json";
import fr from "./strings.fr.json";

// Primoria, K: send each number stone to the cave for pairs or the cave for one left over (even and odd to 10).
export default defineWorldGame({
  manifest,
  label: { en: en.label, fr: fr.label },
  land: "K",
  spec: { world: "nt", family: "gemdoors" },
  strings: { en, fr },
  hint: (question, attempts) => `hint.${(question["payload"] as { gems: boolean }).gems ? "gems" : "number"}.${String(attempts)}`,
});
