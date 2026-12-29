import { defineWorldGame } from "../../../../shared/world-games/mintopia.js";

import manifest from "./activity.json";
import en from "./strings.en.json";
import fr from "./strings.fr.json";

// Mintopia, G1: coins and notes lie on a treasure table; the child puts a name label on each one.
export default defineWorldGame({
  manifest,
  label: { en: en.label, fr: fr.label },
  land: "G1",
  spec: { world: "mon", family: "nameMoney" },
  strings: { en, fr },
  hint: (_question, attempts) => `hint.${Math.min(attempts, 3)}`,
});
