import { defineWorldGame } from "../../../../shared/world-games/numeria.js";
import { numeriaCountFeedback } from "../../../../shared/world-games/numeriaHints.js";

import manifest from "./activity.json";
import en from "./strings.en.json";
import fr from "./strings.fr.json";

// Numeria, G2: a mini-game whose numbers are rolled fresh from the seeded rng for every question.
export default defineWorldGame({
  manifest,
  label: { en: en.label, fr: fr.label },
  land: "G2",
  spec: { world: "ns", family: "next", steps: [2, 3, 5, 10], dir: "down" },
  ...numeriaCountFeedback,
});
