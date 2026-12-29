import { defineWorldGame } from "../../../../shared/world-games/puzzleton.js";

import manifest from "./activity.json";
import en from "./strings.en.json";
import fr from "./strings.fr.json";

// Puzzleton, G6: a mini-game whose numbers are rolled fresh from the seeded rng for every question.
export default defineWorldGame({
  manifest,
  label: { en: en.label, fr: fr.label },
  land: "G6",
  spec: { world: "psr", family: "claim", kind: "proofLetters" },
});
