import { defineWorldGame } from "../../../../shared/world-games/geomeria.js";

import manifest from "./activity.json";
import en from "./strings.en.json";
import fr from "./strings.fr.json";

// Geomeria, K: build a beach tower, finding which solids, which way up and in which order will stay.
export default defineWorldGame({
  manifest,
  label: { en: en.label, fr: fr.label },
  land: "K",
  spec: { world: "geo", family: "towerup" },
  strings: { en, fr },
  // The cone tier swaps the last hint for one about the point.
  hint: (q, attempts) => (attempts >= 3 && q["promptKey"] === "towerup.cone" ? "hint.cone" : `hint.${Math.min(attempts, 3)}`),
});
