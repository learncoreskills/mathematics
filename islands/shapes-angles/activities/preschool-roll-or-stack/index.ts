import { defineWorldGame } from "../../../../shared/world-games/geomeria.js";

import manifest from "./activity.json";
import en from "./strings.en.json";
import fr from "./strings.fr.json";

// Geomeria, K: Ramp Predictor. Guess whether each solid rolls or stays on the ramp, and whether a block stays on
// top of it, then let go and watch.
export default defineWorldGame({
  manifest,
  label: { en: en.label, fr: fr.label },
  land: "K",
  spec: { world: "geo", family: "slideramp" },
  strings: { en, fr },
  hint: (_question, attempts) => `hint.${Math.min(attempts, 3)}`,
});
