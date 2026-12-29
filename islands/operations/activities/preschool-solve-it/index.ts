import { defineWorldGame } from "../../../../shared/world-games/operon.js";

import manifest from "./activity.json";
import en from "./strings.en.json";
import fr from "./strings.fr.json";

// Operon Isles, K: Finger Hands. The child acts out each part of a join or separate story on two hands, then says how
// many there are now.
export default defineWorldGame({
  manifest,
  label: { en: en.label, fr: fr.label },
  land: "K",
  spec: { world: "op", family: "hands" },
  strings: { en, fr },
  hint: (_question, attempts) => (attempts === 1 ? "hint.1" : attempts === 2 ? "hint.2" : "hint.3"),
});
