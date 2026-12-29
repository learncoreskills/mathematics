import { defineFractopiaGame } from "../../../../shared/fractopia-games/defineGame.js";

import manifest from "./activity.json";
import en from "./strings.en.json";
import fr from "./strings.fr.json";

// Fractopia, K: Fair Cake Check. The child lays one cake piece on another, then says "fair" or "not fair".
export default defineFractopiaGame({
  manifest,
  label: { en: en.label, fr: fr.label },
  land: "K",
  spec: { family: "cakeCheck" },
  strings: { en, fr },
  hint: (question, attempts) => {
    if (attempts === 2 && (question["payload"] as { turns: boolean }).turns) return "hint.turn";
    return `hint.${Math.min(attempts, 3)}`;
  },
});
