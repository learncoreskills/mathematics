import { defineFractopiaGame } from "../../../../shared/fractopia-games/defineGame.js";

import manifest from "./activity.json";
import en from "./strings.en.json";
import fr from "./strings.fr.json";

// Fractopia, G1: Fair or Left Over? The child pairs toys off into two lines and sorts each basket into "fair halves"
// (naming the half) or "one left over". The hints follow what is on screen at each tier.
export default defineFractopiaGame({
  manifest,
  label: { en: en.label, fr: fr.label },
  land: "G1",
  spec: { family: "pairOff" },
  strings: { en, fr },
  hint: (question, attempts) => `po.${(question["payload"] as { mode: string }).mode}.${Math.min(attempts, 3)}`,
});
