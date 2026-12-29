import { defineWorldGame } from "../../../../shared/world-games/zoomia.js";

import manifest from "./activity.json";
import en from "./strings.en.json";
import fr from "./strings.fr.json";

// Zoomia, G1: Ten Card Rally. Fill one card up to ten with part of the other, add what is left, cross the finish.
export default defineWorldGame({
  manifest,
  label: { en: en.label, fr: fr.label },
  land: "G1",
  spec: { world: "fl", family: "tenrally" },
  strings: { en, fr },
  hint: (_question, attempts) => `hint.${Math.min(attempts, 3)}`,
});
