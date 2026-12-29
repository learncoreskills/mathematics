import { defineWorldGame } from "../../../../shared/world-games/primoria.js";

import manifest from "./activity.json";
import en from "./strings.en.json";
import fr from "./strings.fr.json";

// Primoria, G5: a mini-game whose numbers are rolled fresh from the seeded rng for every question.
export default defineWorldGame({
  manifest,
  label: { en: en.label, fr: fr.label },
  land: "G5",
  spec: { world: "nt", family: "divis", kind: "detect", rules: [2, 3, 4, 5, 6, 9, 10] },
});
