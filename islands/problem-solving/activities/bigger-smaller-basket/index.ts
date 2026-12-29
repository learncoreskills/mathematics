import { defineWorldGame } from "../../../../shared/world-games/puzzleton.js";

import manifest from "./activity.json";
import en from "./strings.en.json";
import fr from "./strings.fr.json";

// Puzzleton, K: put a math word card (more, fewer, same, equal) on each of two baskets of puzzle pieces.
export default defineWorldGame({
  manifest,
  label: { en: en.label, fr: fr.label },
  land: "K",
  spec: { world: "psr", family: "baskets" },
  strings: { en, fr },
  hint: (_question, attempts) => `hint.${String(Math.min(attempts, 3))}`,
});
