import { defineFractopiaGame } from "../../../../shared/fractopia-games/defineGame.js";

import manifest from "./activity.json";
import en from "./strings.en.json";
import fr from "./strings.fr.json";

// Fractopia, G1: Strip Stack. The child piles up quarter (or half) strips and slides them over another strip,
// to see that two quarters are exactly as long as one half.
export default defineFractopiaGame({
  manifest,
  label: { en: en.label, fr: fr.label },
  land: "G1",
  spec: { family: "stripStack" },
  strings: { en, fr },
  hint: (_question, attempts) => `hint.${Math.min(attempts, 3)}`,
});
