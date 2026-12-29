import { defineWorldGame } from "../../../../shared/world-games/chronia.js";

import manifest from "./activity.json";
import en from "./strings.en.json";
import fr from "./strings.fr.json";

// Chronia, K: the Camel Word Trail. The child drops before, after, now or later into sentences about a day.
export default defineWorldGame({
  manifest,
  label: { en: en.label, fr: fr.label },
  land: "K",
  spec: { world: "tim", family: "timewords" },
  strings: { en, fr },
  hint: (_q, attempts) => (attempts < 1 ? undefined : `hint.${Math.min(attempts, 3)}`),
});
