import { algEqualFeedback } from "../../../../shared/world-games/algHints.js";
import { defineWorldGame } from "../../../../shared/world-games/patternia.js";

import manifest from "./activity.json";
import en from "./strings.en.json";
import fr from "./strings.fr.json";

// Patternia, G1: a mini-game whose numbers are rolled fresh from the seeded rng for every question.
export default defineWorldGame({
  manifest,
  label: { en: en.label, fr: fr.label },
  land: "G1",
  spec: { world: "alg", family: "equal", kind: "missAdd", variant: "equalsFirst" },
  ...algEqualFeedback,
});
