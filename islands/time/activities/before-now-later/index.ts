import { defineWorldGame } from "../../../../shared/world-games/chronia.js";

import manifest from "./activity.json";
import en from "./strings.en.json";
import fr from "./strings.fr.json";

// Chronia, K: the Now Spotlight. Events of one school day are laid before, under or after the light.
export default defineWorldGame({
  manifest,
  label: { en: en.label, fr: fr.label },
  land: "K",
  spec: { world: "tim", family: "spotlight" },
  strings: { en, fr },
  hint: (q, attempts) => {
    if (attempts < 1) return undefined;
    if (attempts >= 3 && q["promptKey"] === "spotNow") return "hint.pins";
    return `hint.${Math.min(attempts, 3)}`;
  },
});
