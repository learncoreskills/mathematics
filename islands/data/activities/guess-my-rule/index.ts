import { defineWorldGame } from "../../../../shared/world-games/chartlands.js";

import manifest from "./activity.json";
import en from "./strings.en.json";
import fr from "./strings.fr.json";

// Chartlands, K, Sorting Square: a magic gate lets one kind of thing through and bounces the rest back. The child tests
// things at the gate, watches which go through, then names the gate's rule by picking the rule card that fits
// (shared/world-games/gate.ts).
export default defineWorldGame({
  manifest,
  label: { en: en.label, fr: fr.label },
  land: "K",
  spec: { world: "dat", family: "gate" },
  strings: { en, fr },
  hint: (_question, attempts) => `hint.${Math.min(attempts, 3)}`,
});
