import { defineWorldGame } from "../../../../shared/world-games/operon.js";

import manifest from "./activity.json";
import en from "./strings.en.json";
import fr from "./strings.fr.json";

// Operon Isles, K: Fact Fishing. A hook shows a plus or minus fact within 5 and the child catches the fish with the
// missing number, three facts to a trip.
export default defineWorldGame({
  manifest,
  label: { en: en.label, fr: fr.label },
  land: "K",
  spec: { world: "op", family: "factfish" },
  strings: { en, fr },
  hint: (question, attempts) => `hint.${String(question["promptKey"]).replace("factfish.", "")}.${String(Math.min(attempts, 3))}`,
});
