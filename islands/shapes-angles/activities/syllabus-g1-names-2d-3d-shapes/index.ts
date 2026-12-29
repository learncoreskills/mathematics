import { defineWorldGame } from "../../../../shared/world-games/geomeria.js";

import manifest from "./activity.json";
import en from "./strings.en.json";
import fr from "./strings.fr.json";

// Geomeria, G1, Corner Cove: flat shapes and solids float in; say Flat or Solid, then name each one.
export default defineWorldGame({
  manifest,
  label: { en: en.label, fr: fr.label },
  land: "G1",
  spec: { world: "geo", family: "shapecart" },
  strings: { en, fr },
  hint: (_question, attempts) => `hint.${Math.min(3, Math.max(1, attempts))}`,
});
