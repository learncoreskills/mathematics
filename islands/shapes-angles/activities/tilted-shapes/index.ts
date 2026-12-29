import { defineWorldGame } from "../../../../shared/world-games/geomeria.js";

import manifest from "./activity.json";
import en from "./strings.en.json";
import fr from "./strings.fr.json";

// Geomeria, K: pose a rectangle or hexagon every which way and stamp it on a poster; it keeps its name.
export default defineWorldGame({
  manifest,
  label: { en: en.label, fr: fr.label },
  land: "K",
  spec: { world: "geo", family: "shapeposter" },
  strings: { en, fr },
  hint: (question, attempts) => `hint.${(question["payload"] as { shape: string }).shape}.${Math.min(attempts, 3)}`,
});
