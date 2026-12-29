import { defineWorldGame } from "../../../../shared/world-games/numeria.js";

import manifest from "./activity.json";
import en from "./strings.en.json";
import fr from "./strings.fr.json";

// Numeria, K: a picture shows for a moment by the creek; the child builds that many pebbles in an empty ten-frame.
export default defineWorldGame({
  manifest,
  label: { en: en.label, fr: fr.label },
  land: "K",
  spec: { world: "ns", family: "tenflash" },
  strings: { en, fr },
  // From 6 up, the second hint is "find the 5 first".
  hint: (question, attempts) => {
    const step = Math.min(attempts, 3);
    const { five } = question["payload"] as { five: boolean };
    return step === 2 && five ? "hint.five" : `hint.${step}`;
  },
});
