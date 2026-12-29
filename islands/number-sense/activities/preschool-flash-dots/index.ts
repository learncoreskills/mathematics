import { defineWorldGame } from "../../../../shared/world-games/numeria.js";

import manifest from "./activity.json";
import en from "./strings.en.json";
import fr from "./strings.fr.json";

// Numeria, K: a picture flashes by the creek; the child says how many without time to count.
export default defineWorldGame({
  manifest,
  label: { en: en.label, fr: fr.label },
  land: "K",
  spec: { world: "ns", family: "fireflyflash" },
  strings: { en, fr },
  // Two groups get the "find the 5 first" hint second.
  hint: (question, attempts) => {
    const { groups } = question["payload"] as { groups: unknown[] };
    const step = Math.min(attempts, 3);
    return step === 2 && groups.length > 1 ? "hint.five" : `hint.${step}`;
  },
});
