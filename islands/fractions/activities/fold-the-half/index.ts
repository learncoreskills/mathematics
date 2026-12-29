import { defineFractopiaGame } from "../../../../shared/fractopia-games/defineGame.js";
import { noShapeTwiceRunning } from "../../../../shared/fractopia-games/foldFlat.js";

import manifest from "./activity.json";
import en from "./strings.en.json";
import fr from "./strings.fr.json";

// Fractopia, K: Pastry Fold. The child drags a corner to fold a sheet so its two sides match, then names one "a half".
export default defineFractopiaGame({
  manifest,
  label: { en: en.label, fr: fr.label },
  land: "K",
  spec: { family: "foldFlat" },
  strings: { en, fr },
  unique: noShapeTwiceRunning(),
  hint: (_question, attempts) => `hint.${Math.min(attempts, 3)}`,
});
