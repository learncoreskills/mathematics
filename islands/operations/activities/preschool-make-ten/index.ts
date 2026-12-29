import { defineWorldGame } from "../../../../shared/world-games/operon.js";

import manifest from "./activity.json";
import en from "./strings.en.json";
import fr from "./strings.fr.json";

// Operon Isles, K: Fill the Ten Tray. The child puts in the coins that make 10 with those already in the tray.
export default defineWorldGame({
  manifest,
  label: { en: en.label, fr: fr.label },
  land: "K",
  spec: { world: "op", family: "tentray" },
  strings: { en, fr },
  hint: (question, attempts) => `hint.${String(question["promptKey"]).replace("tentray.", "")}.${String(Math.min(attempts, 3))}`,
});
