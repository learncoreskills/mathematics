import { defineWorldGame } from "../../../../shared/world-games/operon.js";

import manifest from "./activity.json";
import en from "./strings.en.json";
import fr from "./strings.fr.json";

// Operon Isles, K: Party Bags. The child packs toys into bags so that every used bag holds the same number
// ("3 bags of 2", no × sign). In the top tier only the toys and the number in each bag are given.
export default defineWorldGame({
  manifest,
  label: { en: en.label, fr: fr.label },
  land: "K",
  spec: { world: "op", family: "partybags" },
  strings: { en, fr },
  hint: (question, attempts) => `hint.${question["promptKey"] === "partybags.t3" ? "all" : "make"}.${String(Math.min(3, Math.max(1, attempts)))}`,
});
