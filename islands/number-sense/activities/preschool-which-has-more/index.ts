import { defineWorldGame } from "../../../../shared/world-games/numeria.js";

import manifest from "./activity.json";
import en from "./strings.en.json";
import fr from "./strings.fr.json";

// Numeria, K: More, Fewer, Same Chute. Compare the two sides of each raft and send it down the chute that fits.
export default defineWorldGame({
  manifest,
  label: { en: en.label, fr: fr.label },
  land: "K",
  spec: { world: "ns", family: "morechute" },
  strings: { en, fr },
  // Mark while counting, then pair, then what a leftover means.
  hint: (_question, attempts) => `hint.${String(Math.min(Math.max(attempts, 1), 3))}`,
});
