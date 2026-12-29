import { defineWorldGame } from "../../../../shared/world-games/numeria.js";
import { numeriaOrderFeedback } from "../../../../shared/world-games/numeriaHints.js";

import manifest from "./activity.json";
import en from "./strings.en.json";
import fr from "./strings.fr.json";

// Numeria, G2: a mini-game whose numbers are rolled fresh from the seeded rng for every question.
export default defineWorldGame({
  manifest,
  label: { en: en.label, fr: fr.label },
  land: "G2",
  // 9999, not 10000: the look-alike roller would bunch every group under an exact power of ten.
  spec: { world: "ns", family: "order", kind: "int", dir: "asc", max: 9999 },
  ...numeriaOrderFeedback,
});
