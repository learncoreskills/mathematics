import { defineWorldGame } from "../../../../shared/world-games/patternia.js";

import manifest from "./activity.json";
import en from "./strings.en.json";
import fr from "./strings.fr.json";

// Patternia, G1: Tile Shop Order. A customer orders a shape far along a growing tile pattern; the child packs the
// tiles it needs and says how many each new shape adds.
export default defineWorldGame({
  manifest,
  label: { en: en.label, fr: fr.label },
  land: "G1",
  spec: { world: "alg", family: "tileorder" },
  strings: { en, fr },
  // The top tier hides shape 2, so its first hint is about the two steps between shape 1 and shape 3.
  hint: (question, attempts) => {
    const gap = (question["payload"] as { gap: boolean }).gap;
    return attempts === 1 && gap ? "hint.gap" : `hint.${Math.min(attempts, 3)}`;
  },
});
