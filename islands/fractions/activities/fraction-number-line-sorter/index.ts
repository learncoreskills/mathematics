import { defineFractopiaGame } from "../../../../shared/fractopia-games/defineGame.js";

import manifest from "./activity.json";
import en from "./strings.en.json";
import fr from "./strings.fr.json";

// Fractopia, G5: a mini-game whose numbers are rolled fresh from the seeded rng for every question.
export default defineFractopiaGame({
  manifest,
  label: { en: en.label, fr: fr.label },
  land: "G5",
  spec: { family: "hopTo", max: 2, den: [2, 3, 4, 5] },
});
