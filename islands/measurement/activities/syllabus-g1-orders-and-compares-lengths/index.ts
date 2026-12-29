import { defineWorldGame } from "../../../../shared/world-games/metrovia.js";

import manifest from "./activity.json";
import en from "./strings.en.json";
import fr from "./strings.fr.json";

// Metrovia, G1: "Clue Lineup". Clue cards compare two pieces of cargo at a time; the child lines up all three.
export default defineWorldGame({
  manifest,
  label: { en: en.label, fr: fr.label },
  land: "G1",
  spec: { world: "mea", family: "cluelineup" },
  strings: { en, fr },
  hint: (_q, attempts) => `hint.${Math.min(Math.max(attempts, 1), 3)}`,
});
