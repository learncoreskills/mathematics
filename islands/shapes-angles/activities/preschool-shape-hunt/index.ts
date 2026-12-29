import { defineWorldGame } from "../../../../shared/world-games/geomeria.js";

import manifest from "./activity.json";
import en from "./strings.en.json";
import fr from "./strings.fr.json";

// Geomeria, K: Shape Hunt in Town. A shape card is shown; the child taps every thing in the street with that shape.
export default defineWorldGame({
  manifest,
  label: { en: en.label, fr: fr.label },
  land: "K",
  spec: { world: "geo", family: "streethunt" },
  strings: { en, fr },
  // The first hint says what the hunted shape looks like; later ones say how to check each thing.
  hint: (question, attempts) => {
    const target = String(question["promptKey"]).split(".")[1]!;
    if (attempts <= 1) return `hint.${target}`;
    const solid = ["sphere", "cube", "cylinder", "cone", "cuboid"].includes(target);
    return `hint.${solid ? "solid" : "flat"}${Math.min(attempts, 3)}`;
  },
});
