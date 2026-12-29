import { defineWorldGame } from "../../../../shared/world-games/chronia.js";

import manifest from "./activity.json";
import en from "./strings.en.json";
import fr from "./strings.fr.json";

// Chronia, K: three desert doors. The child hears what happened or will happen and puts each picture through
// Yesterday, Today or Tomorrow. The sleeps decide which door, not the verb.
export default defineWorldGame({
  manifest,
  label: { en: en.label, fr: fr.label },
  land: "K",
  spec: { world: "tim", family: "daydoors" },
  strings: { en, fr },
  hint: (question, attempts) => `hint.${String(Math.min(attempts, 3))}.${question["promptKey"] as string}`,
});
