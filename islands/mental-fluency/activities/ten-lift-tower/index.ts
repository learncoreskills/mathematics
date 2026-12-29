import { defineWorldGame } from "../../../../shared/world-games/zoomia.js";

import manifest from "./activity.json";
import en from "./strings.en.json";
import fr from "./strings.fr.json";

// Zoomia, G1: Which Lift Moved? Find the ten the red lift added or took away, then use it on the blue lift.
export default defineWorldGame({
  manifest,
  label: { en: en.label, fr: fr.label },
  land: "G1",
  spec: { world: "fl", family: "liftmove" },
  strings: { en, fr },
  hint: (_question, attempts) => `hint.${Math.min(attempts, 3)}`,
});
