import { defineWorldGame } from "../../../../shared/world-games/puzzleton.js";

import manifest from "./activity.json";
import en from "./strings.en.json";
import fr from "./strings.fr.json";

// Puzzleton, K: put keys in your bag until a sentence with "more", "fewer", "the same" or "equal" is true.
export default defineWorldGame({
  manifest,
  label: { en: en.label, fr: fr.label },
  land: "K",
  spec: { world: "psr", family: "sayTray" },
  strings: { en, fr },
  hint: (_question, attempts) => `hint.${String(Math.min(attempts, 3))}`,
});
