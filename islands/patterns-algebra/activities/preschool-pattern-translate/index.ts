import { defineWorldGame } from "../../../../shared/world-games/patternia.js";

import manifest from "./activity.json";
import en from "./strings.en.json";
import fr from "./strings.fr.json";

// Patternia, K: copy a dance pattern into lights, instruments or singers, with a code the child chooses.
export default defineWorldGame({
  manifest,
  label: { en: en.label, fr: fr.label },
  land: "K",
  spec: { world: "alg", family: "dub" },
  strings: { en, fr },
  hint: (_question, attempts) => `hint.${Math.min(attempts, 3)}`,
});
