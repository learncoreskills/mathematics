import { defineWorldGame } from "../../../../shared/world-games/operon.js";
import { operonOrderFeedback } from "../../../../shared/world-games/operonHints.js";

import manifest from "./activity.json";
import en from "./strings.en.json";
import fr from "./strings.fr.json";

// Operon Isles, G3: a mini-game whose numbers are rolled fresh from the seeded rng for every question.
export default defineWorldGame({
  manifest,
  label: { en: en.label, fr: fr.label },
  land: "G3",
  spec: { world: "op", family: "order", kind: "which", mode: "brackets" },
  ...operonOrderFeedback,
});
