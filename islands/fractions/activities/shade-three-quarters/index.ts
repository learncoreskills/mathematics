import { defineFractopiaGame } from "../../../../shared/fractopia-games/defineGame.js";

import manifest from "./activity.json";
import en from "./strings.en.json";
import fr from "./strings.fr.json";

// Fractopia, G1: Paint Three Quarters. The child paints three quarters of a tiled beach-hut door, then builds the
// fraction painted.
export default defineFractopiaGame({
  manifest,
  label: { en: en.label, fr: fr.label },
  land: "G1",
  spec: { family: "doorPaint" },
  strings: { en, fr },
  hint: (_question, attempts) => `hint.${Math.min(attempts, 3)}`,
});
