import { defineFractopiaGame } from "../../../../shared/fractopia-games/defineGame.js";

import manifest from "./activity.json";
import en from "./strings.en.json";
import fr from "./strings.fr.json";

// Fractopia, K: Toy Box Deal. The child puts toys one by one into two boxes, the same in each, then says the half.
export default defineFractopiaGame({
  manifest,
  label: { en: en.label, fr: fr.label },
  land: "K",
  spec: { family: "toyDeal" },
  strings: { en, fr },
  hint: (_question, attempts) => `hint.${attempts}`,
});
