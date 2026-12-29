import { defineWorldGame } from "../../../../shared/world-games/wayfinder.js";

import manifest from "./activity.json";
import en from "./strings.en.json";
import fr from "./strings.fr.json";

// Wayfinder Reach, K: Toy Spotter. Hear where a toy is (in, on, under, next to) and tap the toy in that place.
export default defineWorldGame({
  manifest,
  label: { en: en.label, fr: fr.label },
  land: "K",
  spec: { world: "pos", family: "toyroom" },
  strings: { en, fr },
  hint: (_question, attempts) => `hint.${Math.min(attempts, 3)}`,
});
