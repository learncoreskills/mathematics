import { defineWorldGame } from "../../../../shared/world-games/patternia.js";
import { depotNames } from "../../../../shared/world-games/depottrain.js";

import manifest from "./activity.json";
import en from "./strings.en.json";
import fr from "./strings.fr.json";

// Patternia, G1: finish a repeating-pattern train from a depot that holds only a few coupled cars of each kind.
export default defineWorldGame({
  manifest,
  label: { en: en.label, fr: fr.label },
  land: "G1",
  spec: { world: "alg", family: "depottrain" },
  strings: { en: { ...en, ...depotNames("en") }, fr: { ...fr, ...depotNames("fr") } },
  hint: (_question, attempts) => `hint.${Math.min(3, attempts)}`,
});
