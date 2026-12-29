import { defineWorldGame } from "../../../../shared/world-games/primoria.js";

import manifest from "./activity.json";
import en from "./strings.en.json";
import fr from "./strings.fr.json";

// Primoria, K: put the cave dancers two by two, then say (or build) the pairs and who is left alone.
export default defineWorldGame({
  manifest,
  label: { en: en.label, fr: fr.label },
  land: "K",
  spec: { world: "nt", family: "dancepairs" },
  strings: { en, fr },
  hint: (question, attempts) => `hint.${String((question["payload"] as { mode: string }).mode)}.${String(attempts)}`,
});
