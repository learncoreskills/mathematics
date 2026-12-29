import { defineWorldGame } from "../../../../shared/world-games/wayfinder.js";

import manifest from "./activity.json";
import en from "./strings.en.json";
import fr from "./strings.fr.json";

// Wayfinder Reach, K: swap the cut-outs on a toy theatre until every position clue is true.
export default defineWorldGame({
  manifest,
  label: { en: en.label, fr: fr.label },
  land: "K",
  spec: { world: "pos", family: "stageswap" },
  strings: { en, fr },
  hint: (_question, attempts) => `hint.${Math.min(attempts, 3)}`,
});
