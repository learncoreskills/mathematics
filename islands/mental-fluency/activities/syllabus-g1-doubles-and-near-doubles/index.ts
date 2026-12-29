import { defineWorldGame } from "../../../../shared/world-games/zoomia.js";

import manifest from "./activity.json";
import en from "./strings.en.json";
import fr from "./strings.fr.json";

// Zoomia, G1: Near Double Bays. Park each sum at a close double, tag it one more or one less, then total it.
export default defineWorldGame({
  manifest,
  label: { en: en.label, fr: fr.label },
  land: "G1",
  spec: { world: "fl", family: "doublebays" },
  strings: { en, fr },
  hint: (_question, attempts) => `hint.${Math.min(attempts, 3)}`,
});
