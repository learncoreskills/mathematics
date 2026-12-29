import { defineWorldGame } from "../../../../shared/world-games/operon.js";

import manifest from "./activity.json";
import en from "./strings.en.json";
import fr from "./strings.fr.json";

// Operon Isles, K: Pier Signboard. The child writes a picture story's number sentence with number and sign tiles.
export default defineWorldGame({
  manifest,
  label: { en: en.label, fr: fr.label },
  land: "K",
  spec: { world: "op", family: "signboard" },
  strings: { en, fr },
  hint: (question, attempts) => `hint.${question["promptKey"] === "signboard.one" ? "one" : "frames"}.${String(Math.min(attempts, 3))}`,
});
