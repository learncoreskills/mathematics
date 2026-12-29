import { defineWorldGame } from "../../../../shared/world-games/numeria.js";

import manifest from "./activity.json";
import en from "./strings.en.json";
import fr from "./strings.fr.json";

// Numeria, K: touch each pond animal exactly once, then say how many while the pond is covered.
export default defineWorldGame({
  manifest,
  label: { en: en.label, fr: fr.label },
  land: "K",
  spec: { world: "ns", family: "touchonce" },
  strings: { en, fr },
  // Each kind of round (every animal, one kind only) has its own second hint.
  hint: (question, attempts) => {
    const step = Math.min(attempts, 3);
    const round = (question["promptKey"] as string).split(".")[1]!;
    return step === 2 ? `hint.${round}.2` : `hint.${step}`;
  },
});
