import { defineFractopiaGame } from "../../../../shared/fractopia-games/defineGame.js";

import manifest from "./activity.json";
import en from "./strings.en.json";
import fr from "./strings.fr.json";

// Fractopia, G1: Name the Stone. A frog hops along stepping stones by quarters and halves, and the child names every
// stone it lands on, counting past 1.
export default defineFractopiaGame({
  manifest,
  label: { en: en.label, fr: fr.label },
  land: "G1",
  spec: { family: "stoneNames" },
  strings: { en, fr },
  // A session never asks for the same five names twice.
  unique: (question) => question.correctId ?? question.id,
  hint: (_question, attempts) => `hint.${Math.min(attempts, 3)}`,
});
