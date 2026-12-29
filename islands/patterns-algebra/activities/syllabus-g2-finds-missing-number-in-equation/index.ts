import { defineWorldGame } from "../../../../shared/world-games/patternia.js";

import manifest from "./activity.json";
import en from "./strings.en.json";
import fr from "./strings.fr.json";

// Patternia, G1 land: Pick the Key. Build the sum that finds the hidden number, then open the chest or door.
export default defineWorldGame({
  manifest,
  label: { en: en.label, fr: fr.label },
  land: "G1",
  spec: { world: "alg", family: "keychest" },
  strings: { en, fr },
  hint: (question, attempts) => `keys.${(question["payload"] as { times: boolean }).times ? "times" : "add"}.${Math.min(attempts, 3)}`,
});
