import { defineFractopiaGame } from "../../../../shared/fractopia-games/defineGame.js";

import manifest from "./activity.json";
import en from "./strings.en.json";
import fr from "./strings.fr.json";

// Fractopia, K: Fill the Pizza Box. The child fills a box with equal slices for the friends, then names one slice.
export default defineFractopiaGame({
  manifest,
  label: { en: en.label, fr: fr.label },
  land: "K",
  spec: { family: "pizzaBox" },
  strings: { en, fr },
  // The last hint names only the parts this round uses.
  hint: (question, attempts) => (attempts < 3 ? `hint.${attempts}` : `hint.3_${(question["payload"] as { friends: number }).friends}`),
});
