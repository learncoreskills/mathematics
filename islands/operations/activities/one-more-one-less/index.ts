import { defineWorldGame } from "../../../../shared/world-games/operon.js";

import manifest from "./activity.json";
import en from "./strings.en.json";
import fr from "./strings.fr.json";

// Operon Isles, K: a take-from story. The child rolls one barrel away and says how many are left.
export default defineWorldGame({
  manifest,
  label: { en: en.label, fr: fr.label },
  land: "K",
  spec: { world: "op", family: "barrel" },
  strings: { en, fr },
  hint: (question, attempts) => {
    const step = String(Math.min(attempts, 3));
    return question["promptKey"] === "barrel.ship" ? `hint.ship.${step}` : `hint.${step}`;
  },
});
