import { beadNames } from "../../../../shared/world-games/beads.js";
import { defineWorldGame } from "../../../../shared/world-games/patternia.js";

import manifest from "./activity.json";
import en from "./strings.en.json";
import fr from "./strings.fr.json";

// Patternia, K: thread the next beads of an AB string, one by one (shared/world-games/beads.ts).
export default defineWorldGame({
  manifest,
  label: { en: en.label, fr: fr.label },
  land: "K",
  spec: { world: "alg", family: "beads" },
  strings: { en: { ...beadNames("en"), ...en }, fr: { ...beadNames("fr"), ...fr } },
  hint: (_question, attempts) => `hint.${Math.min(attempts, 3)}`,
});
