import { defineWorldGame } from "../../../../shared/world-games/numeria.js";

import manifest from "./activity.json";
import en from "./strings.en.json";
import fr from "./strings.fr.json";

// Numeria, K: the sign shows a number and the creek hides cards; catch every card with the same number.
export default defineWorldGame({
  manifest,
  label: { en: en.label, fr: fr.label },
  land: "K",
  spec: { world: "ns", family: "numberhunt" },
  strings: { en, fr },
  hint: (question, attempts) => `hint.${String(Math.min(3, attempts))}.${String(question["promptKey"]).split(".")[1]!}`,
});
