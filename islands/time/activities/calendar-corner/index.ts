import { defineWorldGame } from "../../../../shared/world-games/chronia.js";

import manifest from "./activity.json";
import en from "./strings.en.json";
import fr from "./strings.fr.json";

// Chronia, K: the wall calendar rings today; name each sticker's day as yesterday, today or tomorrow.
export default defineWorldGame({
  manifest,
  label: { en: en.label, fr: fr.label },
  land: "K",
  spec: { world: "tim", family: "calcorner" },
  strings: { en, fr },
  hint: (question, attempts) => `hint.${String(Math.min(attempts, 3))}.${question["promptKey"] as string}`,
});
