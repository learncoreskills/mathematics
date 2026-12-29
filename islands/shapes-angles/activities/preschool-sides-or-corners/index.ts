import { defineWorldGame } from "../../../../shared/world-games/geomeria.js";

import manifest from "./activity.json";
import en from "./strings.en.json";
import fr from "./strings.fr.json";

// Geomeria, K: Ladybird Stop. Name the part of the shape under each dot: corner, straight side or curved edge.
export default defineWorldGame({
  manifest,
  label: { en: en.label, fr: fr.label },
  land: "K",
  spec: { world: "geo", family: "ladybird" },
  strings: { en, fr },
  // The first tier has no curves, so its hints do not mention them.
  hint: (question, attempts) => `hint.${question["promptKey"] === "ladybird.two" ? "two" : "three"}.${Math.min(attempts, 3)}`,
});
