import { defineWorldGame } from "../../../../shared/world-games/patternia.js";
import { trainNames } from "../../../../shared/world-games/train.js";

import manifest from "./activity.json";
import en from "./strings.en.json";
import fr from "./strings.fr.json";

// Patternia, K: mend a music train whose two instruments take turns: fill an empty wagon, swap a wrong one
// (shared/world-games/train.ts).
export default defineWorldGame({
  manifest,
  label: { en: en.label, fr: fr.label },
  land: "K",
  spec: { world: "alg", family: "pattern", kind: "train" },
  strings: { en: { ...trainNames("en"), ...en }, fr: { ...trainNames("fr"), ...fr } },
  hint: (_question, attempts) => `hint.${Math.min(attempts, 3)}`,
});
