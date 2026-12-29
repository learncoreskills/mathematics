import { defineWorldGame } from "../../../../shared/world-games/metrovia.js";
import type { Gate } from "../../../../shared/world-games/gatesorter.js";

import manifest from "./activity.json";
import en from "./strings.en.json";
import fr from "./strings.fr.json";

// Metrovia, K: try each parcel at a gate, then sort it by size word (small/big, short/tall, short/long).
export default defineWorldGame({
  manifest,
  label: { en: en.label, fr: fr.label },
  land: "K",
  spec: { world: "mea", family: "gatesorter" },
  strings: { en, fr },
  hint: (q, attempts) => (attempts === 1 ? `hint.${(q["payload"] as { gate: Gate }).gate.kind}` : "hint.back"),
});
