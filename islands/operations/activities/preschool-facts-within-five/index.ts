import { defineWorldGame } from "../../../../shared/world-games/operon.js";

import manifest from "./activity.json";
import en from "./strings.en.json";
import fr from "./strings.fr.json";

// Operon Isles, K: Fact Crates. Plus and minus fact cards within 5 ride a belt on the pier and the child sorts each one
// into the crate with the same answer.
export default defineWorldGame({
  manifest,
  label: { en: en.label, fr: fr.label },
  land: "K",
  spec: { world: "op", family: "factcrates" },
  strings: { en, fr },
  hint: (question, attempts) => `hint.${String(question["promptKey"]).replace("factcrates.", "")}.${String(Math.min(attempts, 3))}`,
});
