import { defineWorldGame } from "../../../../shared/world-games/metrovia.js";

import manifest from "./activity.json";
import en from "./strings.en.json";
import fr from "./strings.fr.json";

// Metrovia, K: Parcel Parade. Test two things at a time, then line 3 to 5 of them up or find the middle one.
export default defineWorldGame({
  manifest,
  label: { en: en.label, fr: fr.label },
  land: "K",
  spec: { world: "mea", family: "parcelparade" },
  strings: { en, fr },
  hint: (question, attempts) => `hint.${(question["payload"] as { attr: string }).attr}.${attempts}`,
});
