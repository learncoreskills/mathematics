import { defineWorldGame } from "../../../../shared/world-games/mintopia.js";

import manifest from "./activity.json";
import en from "./strings.en.json";
import fr from "./strings.fr.json";

// Mintopia, K: a memory game. Flip a coin or note and a toy's price picture, and keep them when they are the same money.
export default defineWorldGame({
  manifest,
  label: { en: en.label, fr: fr.label },
  land: "K",
  spec: { world: "mon", family: "coinPairs" },
  strings: { en, fr },
  hint: (question, attempts) => (question["promptKey"] === "coinPairsSketch" && attempts > 1 ? "hint.sketch" : `hint.${Math.min(attempts, 3)}`),
});
