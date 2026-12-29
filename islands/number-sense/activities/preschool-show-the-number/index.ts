import { defineWorldGame } from "../../../../shared/world-games/numeria.js";

import manifest from "./activity.json";
import en from "./strings.en.json";
import fr from "./strings.fr.json";

// Numeria, K: creek animals to count, and a tag on which the child writes how many there are (0 to 20).
export default defineWorldGame({
  manifest,
  label: { en: en.label, fr: fr.label },
  land: "K",
  spec: { world: "ns", family: "numbertag" },
  strings: { en, fr },
  hint: (question, attempts) => {
    const step = Math.min(3, attempts);
    return step === 2 && question["promptKey"] === "numbertag.pond" ? "hint.2.pond" : `hint.${String(step)}`;
  },
});
