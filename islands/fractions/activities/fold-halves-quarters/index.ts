import { defineFractopiaGame } from "../../../../shared/fractopia-games/defineGame.js";
import { noOrderTwiceRunning } from "../../../../shared/fractopia-games/quarterFold.js";

import manifest from "./activity.json";
import en from "./strings.en.json";
import fr from "./strings.fr.json";

// Fractopia, K: Fold Twice, Find Four. The child places two folds in a pastry, opens it and names one part "a quarter".
export default defineFractopiaGame({
  manifest,
  label: { en: en.label, fr: fr.label },
  land: "K",
  spec: { family: "quarterFold" },
  strings: { en, fr },
  unique: noOrderTwiceRunning(),
  hint: (_question, attempts) => `hint.${Math.min(attempts, 3)}`,
});
