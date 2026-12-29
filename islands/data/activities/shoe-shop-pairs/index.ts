import { defineWorldGame } from "../../../../shared/world-games/chartlands.js";

import manifest from "./activity.json";
import en from "./strings.en.json";
import fr from "./strings.fr.json";

// Chartlands, K, Sorting Square: the child puts each shoe with its partner and counts the pairs
// (shared/world-games/shoepairs.ts).
export default defineWorldGame({
  manifest,
  label: { en: en.label, fr: fr.label },
  land: "K",
  spec: { world: "dat", family: "shoepairs" },
  strings: { en, fr },
  hint: (question, attempts) => `hint.${question["promptKey"] === "spTogether" ? "go." : ""}${Math.min(attempts, 3)}`,
});
