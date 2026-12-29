import { defineWorldGame } from "../../../../shared/world-games/patternia.js";

import manifest from "./activity.json";
import en from "./strings.en.json";
import fr from "./strings.fr.json";

// Patternia, G1, Balance Bay: a trail of numbered footprints. The child picks the rule badge and writes the
// washed-away numbers.
export default defineWorldGame({
  manifest,
  label: { en: en.label, fr: fr.label },
  land: "G1",
  spec: { world: "alg", family: "prints" },
  strings: { en, fr },
  hint: (_question, attempts) => `hint.${Math.min(attempts, 3)}`,
});
