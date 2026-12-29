import { defineWorldGame } from "../../../../shared/world-games/patternia.js";

import manifest from "./activity.json";
import en from "./strings.en.json";
import fr from "./strings.fr.json";

// Patternia, G1: run a cave story backwards to find the number at the start, or the number that left.
export default defineWorldGame({
  manifest,
  label: { en: en.label, fr: fr.label },
  land: "G1",
  spec: { world: "alg", family: "batcave" },
  strings: { en, fr },
  // hint.1 is the same for every story; the next two follow the kind of story (the prompt ends in out, in or gone).
  hint: (question, attempts) => {
    if (attempts < 1) return undefined;
    const mode = String(question["promptKey"]).split(".").pop();
    return attempts === 1 ? "hint.1" : `hint.${Math.min(attempts, 3)}.${mode}`;
  },
});
