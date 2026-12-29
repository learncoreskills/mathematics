import { defineWorldGame } from "../../../../shared/world-games/numeria.js";

import manifest from "./activity.json";
import en from "./strings.en.json";
import fr from "./strings.fr.json";

// Numeria, K: the child judges a creek race, giving marked swimmers a place ribbon (1st to 5th, last) or a number
// card that says how many swim in front of or behind them.
export default defineWorldGame({
  manifest,
  label: { en: en.label, fr: fr.label },
  land: "K",
  spec: { world: "ns", family: "racejudge" },
  strings: { en, fr },
  hint: (_question, attempts) => `hint.${String(Math.min(3, attempts))}`,
});
