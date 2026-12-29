import { defineWorldGame } from "../../../../shared/world-games/geomeria.js";

import manifest from "./activity.json";
import en from "./strings.en.json";
import fr from "./strings.fr.json";

// Geomeria, G1 (Corner Cove): line up arrow cards so a pen robot draws a copy of the picture on empty dot paper.
export default defineWorldGame({
  manifest,
  label: { en: en.label, fr: fr.label },
  land: "G1",
  spec: { world: "geo", family: "pencopy" },
  strings: { en, fr },
  hint: (_question, attempts) => `hint.${Math.min(attempts, 3)}`,
});
