import { defineWorldGame } from "../../../../shared/world-games/patternia.js";
import { spliceNames } from "../../../../shared/world-games/splice.js";

import manifest from "./activity.json";
import en from "./strings.en.json";
import fr from "./strings.fr.json";

// Patternia, K: the band's tune has closed up (a beat fell out, or an extra one slipped in) with no empty box to show
// where. The child finds where the repeat breaks, then puts a beat back in or takes one out; counting the beats
// against the beats wanted tells which (shared/world-games/splice.ts).
export default defineWorldGame({
  manifest,
  label: { en: en.label, fr: fr.label },
  land: "K",
  spec: { world: "alg", family: "splice" },
  strings: { en: { ...spliceNames("en"), ...en }, fr: { ...spliceNames("fr"), ...fr } },
  hint: (_question, attempts) => `hint.${Math.min(attempts, 3)}`,
});
