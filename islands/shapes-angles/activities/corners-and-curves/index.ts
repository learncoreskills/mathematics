import { defineWorldGame } from "../../../../shared/world-games/geomeria.js";

import manifest from "./activity.json";
import en from "./strings.en.json";
import fr from "./strings.fr.json";

// Geomeria, K, Shape Shore: Pointy or Round Hoops. The child sorts drawn shapes by their corners and curved edges.
export default defineWorldGame({
  manifest,
  label: { en: en.label, fr: fr.label },
  land: "K",
  spec: { world: "geo", family: "hoops" },
  strings: { en, fr },
  hint: (_question, attempts) => `hint.${Math.min(attempts, 3)}`,
});
