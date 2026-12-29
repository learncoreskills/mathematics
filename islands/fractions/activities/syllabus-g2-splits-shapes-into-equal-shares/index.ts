import { defineFractopiaGame } from "../../../../shared/fractopia-games/defineGame.js";

import manifest from "./activity.json";
import en from "./strings.en.json";
import fr from "./strings.fr.json";

// Fractopia, G1: Fix the Wobbly Cut. One line on a chocolate bar, sandwich or pizza is wrong; the child moves it so
// that all the shares are equal.
export default defineFractopiaGame({
  manifest,
  label: { en: en.label, fr: fr.label },
  land: "G1",
  spec: { family: "wobblyCut" },
  strings: { en, fr },
  // With two shares none match yet; the last hint depends on whether there are squares to count.
  hint: (question, attempts) => {
    const { food, shares } = question["payload"] as { food: string; shares: number };
    if (attempts >= 3) return food === "bar" ? "hint.3_squares" : "hint.3_plain";
    return attempts === 2 && shares === 2 ? "hint.2_half" : `hint.${attempts}`;
  },
});
