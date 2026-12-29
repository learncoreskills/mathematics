import { defineWorldGame } from "../../../../shared/world-games/chronia.js";

import manifest from "./activity.json";
import en from "./strings.en.json";
import fr from "./strings.fr.json";

// Chronia, K: the wind mixed up the baskets on the dunes; move each picture to the part of the day where it belongs.
export default defineWorldGame({
  manifest,
  label: { en: en.label, fr: fr.label },
  land: "K",
  spec: { world: "tim", family: "sunmoon" },
  strings: { en, fr },
  hint: (question, attempts) => `hint.${String(Math.min(attempts, 3))}.${question["promptKey"] as string}`,
});
