import { defineWorldGame } from "../../../../shared/world-games/geomeria.js";

import manifest from "./activity.json";
import en from "./strings.en.json";
import fr from "./strings.fr.json";

// Geomeria, K: pick the two pieces of sea glass that join into the glowing shape.
export default defineWorldGame({
  manifest,
  label: { en: en.label, fr: fr.label },
  land: "K",
  spec: { world: "geo", family: "seaglass" },
  strings: { en, fr },
  hint: (_q, attempts) => `hint.${Math.min(attempts, 3)}`,
});
