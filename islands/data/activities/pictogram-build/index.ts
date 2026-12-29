import { defineWorldGame } from "../../../../shared/world-games/chartlands.js";

import manifest from "./activity.json";
import en from "./strings.en.json";
import fr from "./strings.fr.json";

// Chartlands, G1: fill a market order chart, one picture for one fruit (a 1:1 pictogram with up to 3 rows).
export default defineWorldGame({
  manifest,
  label: { en: en.label, fr: fr.label },
  land: "G1",
  spec: { world: "dat", family: "orderfill" },
  strings: { en, fr },
  hint: (_q, attempts) => `hint.${String(Math.min(attempts, 3))}`,
});
