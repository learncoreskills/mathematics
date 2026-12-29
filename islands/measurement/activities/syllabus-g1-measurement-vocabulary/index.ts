import { fibSentences } from "../../../../shared/world-games/fibfact.js";
import { defineWorldGame } from "../../../../shared/world-games/metrovia.js";

import manifest from "./activity.json";
import en from "./strings.en.json";
import fr from "./strings.fr.json";

// Metrovia, G1: Fib or Fact. A parrot on the pier says one measuring sentence under each picture; the child stamps
// every sentence fact or fib.
export default defineWorldGame({
  manifest,
  label: { en: en.label, fr: fr.label },
  land: "G1",
  spec: { world: "mea", family: "fibfact" },
  strings: { en: { ...en, ...fibSentences("en") }, fr: { ...fr, ...fibSentences("fr") } },
  hint: (_question, attempts) => `hint.${String(Math.min(attempts, 3))}`,
});
