import { defineWorldGame } from "../../../../shared/world-games/puzzleton.js";

import manifest from "./activity.json";
import en from "./strings.en.json";
import fr from "./strings.fr.json";

// Puzzleton, K: say who has more, fewer or the same, then even up two piles of puzzle pieces until they are equal.
export default defineWorldGame({
  manifest,
  label: { en: en.label, fr: fr.label },
  land: "K",
  spec: { world: "psr", family: "evenUp" },
  strings: { en, fr },
  hint: (_question, attempts) => `hint.${String(Math.min(attempts, 3))}`,
});
