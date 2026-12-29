import { defineWorldGame } from "../../../../shared/world-games/metrovia.js";

import manifest from "./activity.json";
import en from "./strings.en.json";
import fr from "./strings.fr.json";

// Metrovia, K: Tool Pairs. Question cards (how long, how heavy, how much inside, hot or cold) are paired with the
// tool that can answer them, on a harbour quay.
export default defineWorldGame({
  manifest,
  label: { en: en.label, fr: fr.label },
  land: "K",
  spec: { world: "mea", family: "toolpairs" },
  strings: { en, fr },
  hint: (_question, attempts) => `hint.${Math.min(attempts, 3)}`,
});
