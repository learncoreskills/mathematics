import { defineWorldGame } from "../../../../shared/world-games/mintopia.js";

import manifest from "./activity.json";
import en from "./strings.en.json";
import fr from "./strings.fr.json";

// Mintopia, G1: coins and notes ride past on a belt, a voice names one, the child snaps it.
export default defineWorldGame({
  manifest,
  label: { en: en.label, fr: fr.label },
  land: "G1",
  spec: { world: "mon", family: "coinBelt" },
  strings: { en, fr },
  hint: (_question, attempts) => `hint.${Math.min(attempts, 3)}`,
});
