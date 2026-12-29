import { defineWorldGame } from "../../../../shared/world-games/numeria.js";

import manifest from "./activity.json";
import en from "./strings.en.json";
import fr from "./strings.fr.json";

// Numeria, K: an otter turns creek cards; the child snaps each one that shows as many as the card before.
export default defineWorldGame({
  manifest,
  label: { en: en.label, fr: fr.label },
  land: "K",
  spec: { world: "ns", family: "dotsnap" },
  strings: { en, fr },
  // Cards past 5 get the "5 and some more" hint second.
  hint: (question, attempts) => {
    const { cards } = question["payload"] as { cards: { n: number }[] };
    const step = Math.min(attempts, 3);
    return step === 2 && cards.some((card) => card.n > 5) ? "hint.five" : `hint.${step}`;
  },
});
