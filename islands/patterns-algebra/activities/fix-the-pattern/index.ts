import { defineWorldGame } from "../../../../shared/world-games/patternia.js";
import { mendNames } from "../../../../shared/world-games/mend.js";

import manifest from "./activity.json";
import en from "./strings.en.json";
import fr from "./strings.fr.json";

// Patternia, K: the band loops one short unit of sounds. The child names the unit (taps the sounds that repeat into the
// repeat box), then mends the tune: a wrong beat, a missing beat, or both (shared/world-games/mend.ts).
export default defineWorldGame({
  manifest,
  label: { en: en.label, fr: fr.label },
  land: "K",
  spec: { world: "alg", family: "mend" },
  strings: { en: { ...mendNames("en"), ...en }, fr: { ...mendNames("fr"), ...fr } },
  hint: (_question, attempts) => `hint.${Math.min(attempts, 3)}`,
});
