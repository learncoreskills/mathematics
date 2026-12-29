import { defineWorldGame } from "../../../../shared/world-games/mintopia.js";

import manifest from "./activity.json";
import en from "./strings.en.json";
import fr from "./strings.fr.json";

// Mintopia, K: Coin or Free? Money buys things; some things are free.
export default defineWorldGame({
  manifest,
  label: { en: en.label, fr: fr.label },
  land: "K",
  spec: { world: "mon", family: "coinFree" },
  strings: { en, fr },
  // The third tier shows where each thing is, so its second hint points at the place.
  hint: (question, attempts) => {
    const step = Math.min(attempts, 3);
    const places = (question["vars"] as { tier: number }).tier >= 3;
    return step === 2 && places ? "hint.place" : `hint.${step}`;
  },
});
