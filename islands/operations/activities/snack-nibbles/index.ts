import { defineWorldGame } from "../../../../shared/world-games/operon.js";

import manifest from "./activity.json";
import en from "./strings.en.json";
import fr from "./strings.fr.json";

// Operon Isles, K: Guess the Nibbles. The child predicts how many snacks a monkey will leave, then watches it eat.
export default defineWorldGame({
  manifest,
  label: { en: en.label, fr: fr.label },
  land: "K",
  spec: { world: "op", family: "nibbles" },
  strings: { en, fr },
  hint: (_question, attempts) => `hint.${String(Math.min(attempts, 3))}`,
});
