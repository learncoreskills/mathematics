import { defineWorldGame } from "../../../../shared/world-games/blockopolis.js";

import manifest from "./activity.json";
import en from "./strings.en.json";
import fr from "./strings.fr.json";

// Blockopolis, K: see each number to 10 as a lit part and a dark part of a ten-window tower.
export default defineWorldGame({
  manifest,
  label: { en: en.label, fr: fr.label },
  land: "K",
  spec: { world: "pv", family: "towerframe" },
  strings: { en, fr },
  hint: (_question, attempts) => `hint.${Math.min(attempts, 3)}`,
});
