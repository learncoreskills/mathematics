import { defineWorldGame } from "../../../../shared/world-games/operon.js";

import manifest from "./activity.json";
import en from "./strings.en.json";
import fr from "./strings.fr.json";

// Operon Isles, K: Bridge Hops. A crab hops across two ten-frame piers: first up to the ten stone, then the rest of the way.
export default defineWorldGame({
  manifest,
  label: { en: en.label, fr: fr.label },
  land: "K",
  spec: { world: "op", family: "bridgehop" },
  strings: { en, fr },
  hint: (_question, attempts) => `hint.${String(Math.min(3, Math.max(1, attempts)))}`,
});
