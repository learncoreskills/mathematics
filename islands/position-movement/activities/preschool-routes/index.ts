import { defineWorldGame } from "../../../../shared/world-games/wayfinder.js";

import manifest from "./activity.json";
import en from "./strings.en.json";
import fr from "./strings.fr.json";

// Teddy's Stepping Stones (Wayfinder Reach, K): follow a short spoken route by hopping and turning a teddy.
export default defineWorldGame({
  manifest,
  label: { en: en.label, fr: fr.label },
  land: "K",
  spec: { world: "pos", family: "teddystones" },
  strings: { en, fr },
  hint: (_q, attempts) => `hint.${Math.min(3, attempts)}`,
});
