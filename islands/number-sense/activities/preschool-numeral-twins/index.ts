import { defineWorldGame } from "../../../../shared/world-games/numeria.js";

import manifest from "./activity.json";
import en from "./strings.en.json";
import fr from "./strings.fr.json";

// Numeria, K: draw a line from each number's lily pad to the pond with that many fish; one card has no twin.
export default defineWorldGame({
  manifest,
  label: { en: en.label, fr: fr.label },
  land: "K",
  spec: { world: "ns", family: "creektwins" },
  strings: { en, fr },
  hint: (question, attempts) => `hint.${String(Math.min(3, attempts))}.${(question["payload"] as { layout: string }).layout}`,
});
