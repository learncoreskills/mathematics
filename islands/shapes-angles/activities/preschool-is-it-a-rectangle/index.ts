import { defineWorldGame } from "../../../../shared/world-games/geomeria.js";

import manifest from "./activity.json";
import en from "./strings.en.json";
import fr from "./strings.fr.json";

// Geomeria, K: shapes march up to the gate, and only rectangles and hexagons (turned, long or thin) may pass.
export default defineWorldGame({
  manifest,
  label: { en: en.label, fr: fr.label },
  land: "K",
  spec: { world: "geo", family: "marchgate" },
  strings: { en, fr },
  hint: (question, attempts) => `mg.hint.${String(question["promptKey"]).split(".")[1]}.${Math.min(attempts, 3)}`,
});
