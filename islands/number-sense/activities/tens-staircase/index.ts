import { defineWorldGame } from "../../../../shared/world-games/numeria.js";
import type { StairMode } from "../../../../shared/world-games/tensstairs.js";

import manifest from "./activity.json";
import en from "./strings.en.json";
import fr from "./strings.fr.json";

// Numeria, K: the child builds a staircase of ten-rods, one more rod per step, and chants the tens to 100.
export default defineWorldGame({
  manifest,
  label: { en: en.label, fr: fr.label },
  land: "K",
  spec: { world: "ns", family: "tensstairs" },
  strings: { en, fr },
  hint: (question, attempts) => {
    const { mode } = question["payload"] as { mode: StairMode };
    return `hint.${mode}.${String(Math.min(3, attempts))}`;
  },
});
