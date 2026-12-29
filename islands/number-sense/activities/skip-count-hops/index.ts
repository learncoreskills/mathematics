import { defineWorldGame } from "../../../../shared/world-games/numeria.js";
import type { HopMode } from "../../../../shared/world-games/hopchant.js";

import manifest from "./activity.json";
import en from "./strings.en.json";
import fr from "./strings.fr.json";

// Numeria, K: a frog crosses the creek in equal hops of 2, 5 or 10 and the chant grows with every landing.
export default defineWorldGame({
  manifest,
  label: { en: en.label, fr: fr.label },
  land: "K",
  spec: { world: "ns", family: "hopchant" },
  strings: { en, fr },
  hint: (question, attempts) => {
    const { mode, step } = question["payload"] as { mode: HopMode; step: number };
    return `hint.${step === 10 ? "tens" : mode}.${String(Math.min(3, attempts))}`;
  },
});
