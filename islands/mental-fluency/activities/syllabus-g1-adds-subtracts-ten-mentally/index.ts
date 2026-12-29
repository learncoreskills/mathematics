import { defineWorldGame } from "../../../../shared/world-games/zoomia.js";

import manifest from "./activity.json";
import en from "./strings.en.json";
import fr from "./strings.fr.json";

// Zoomia, G1: Hundred Grid Cruise. Steer a boat one row on a foggy hundred chart for 10 more or 10 less.
export default defineWorldGame({
  manifest,
  label: { en: en.label, fr: fr.label },
  land: "G1",
  spec: { world: "fl", family: "gridcruise" },
  strings: { en, fr },
  hint: (_q, attempts) => `hint.${Math.min(Math.max(attempts, 1), 3)}`,
});
