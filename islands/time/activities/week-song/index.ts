import { defineWorldGame } from "../../../../shared/world-games/chronia.js";

import manifest from "./activity.json";
import en from "./strings.en.json";
import fr from "./strings.fr.json";

// Chronia, K: Catch the Week Song. The child says the days in order by catching the next day's falling note.
export default defineWorldGame({
  manifest,
  label: { en: en.label, fr: fr.label },
  land: "K",
  spec: { world: "tim", family: "weeksong" },
  strings: { en, fr },
  hint: (_question, attempts) => `hint.${Math.min(attempts, 3)}`,
});
