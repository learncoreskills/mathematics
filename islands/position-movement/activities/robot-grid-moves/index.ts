import { defineWorldGame } from "../../../../shared/world-games/wayfinder.js";

import manifest from "./activity.json";
import en from "./strings.en.json";
import fr from "./strings.fr.json";

// Wayfinder Reach, K: read a short route and predict the square where the robot will stop.
export default defineWorldGame({
  manifest,
  label: { en: en.label, fr: fr.label },
  land: "K",
  spec: { world: "pos", family: "roborun" },
  strings: { en, fr },
  hint: (_q, attempts) => `hint.${Math.min(3, attempts)}`,
});
