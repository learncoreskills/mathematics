import { defineWorldGame } from "../../../../shared/world-games/operon.js";

import manifest from "./activity.json";
import en from "./strings.en.json";
import fr from "./strings.fr.json";

// Operon Isles, K: Teen Train. The child sends cargo from the back carriage into the front one until it holds ten, then picks the number on the train.
export default defineWorldGame({
  manifest,
  label: { en: en.label, fr: fr.label },
  land: "K",
  spec: { world: "op", family: "teentrain" },
  strings: { en, fr },
  hint: (question, attempts) => `hint.${String(question["promptKey"]).replace("teentrain.", "")}.${String(Math.min(3, Math.max(1, attempts)))}`,
});
