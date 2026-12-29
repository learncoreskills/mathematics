import { defineWorldGame } from "../../../../shared/world-games/patternia.js";
import { lanternNames } from "../../../../shared/world-games/lantern.js";

import manifest from "./activity.json";
import en from "./strings.en.json";
import fr from "./strings.fr.json";

// Patternia, K: read a row of lanterns with a colour = sound key and play its sounds on the pads (shared/world-games/lantern.ts).
export default defineWorldGame({
  manifest,
  label: { en: en.label, fr: fr.label },
  land: "K",
  spec: { world: "alg", family: "lantern" },
  strings: { en: { ...lanternNames("en"), ...en }, fr: { ...lanternNames("fr"), ...fr } },
  hint: (_question, attempts) => `hint.${Math.min(attempts, 3)}`,
});
