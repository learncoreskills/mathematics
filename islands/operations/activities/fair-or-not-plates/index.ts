import { defineWorldGame } from "../../../../shared/world-games/operon.js";

import manifest from "./activity.json";
import en from "./strings.en.json";
import fr from "./strings.fr.json";

// Operon Isles, K: Deal Out the Feast. The child deals fruit one piece at a time to 2 or 3 island friends (and takes extras
// back when a friend grabbed too many) until every plate holds the same, then says how many each friend has.
export default defineWorldGame({
  manifest,
  label: { en: en.label, fr: fr.label },
  land: "K",
  spec: { world: "op", family: "dealout" },
  strings: { en, fr },
  hint: (question, attempts) => `hint.${String(question["promptKey"]).split(".")[1] ?? "t1"}.${String(Math.min(3, Math.max(1, attempts)))}`,
});
