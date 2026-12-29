import { defineWorldGame } from "../../../../shared/world-games/chronia.js";

import manifest from "./activity.json";
import en from "./strings.en.json";
import fr from "./strings.fr.json";

// Chronia, K: turn a sky dial on the dunes to the part of the day when each activity card happens.
export default defineWorldGame({
  manifest,
  label: { en: en.label, fr: fr.label },
  land: "K",
  spec: { world: "tim", family: "skydial" },
  strings: { en, fr },
  hint: (question, attempts) => `hint.${String(Math.min(attempts, 3))}.${question["promptKey"] as string}`,
});
