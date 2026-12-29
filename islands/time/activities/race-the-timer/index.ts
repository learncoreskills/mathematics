import { defineWorldGame } from "../../../../shared/world-games/chronia.js";

import manifest from "./activity.json";
import en from "./strings.en.json";
import fr from "./strings.fr.json";

// Chronia, K: a sand-timer race. Friends' activities are measured against a sand timer that lasts as long as another one.
export default defineWorldGame({
  manifest,
  label: { en: en.label, fr: fr.label },
  land: "K",
  spec: { world: "tim", family: "dunerace" },
  strings: { en, fr },
  hint: (question) => `hint.${(question["payload"] as { mode: string }).mode}`,
});
