import { defineWorldGame } from "../../../../shared/world-games/numeria.js";

import manifest from "./activity.json";
import en from "./strings.en.json";
import fr from "./strings.fr.json";

// Numeria, K: an otter counts creek animals, one number word each; the child picks the tag that says how many.
export default defineWorldGame({
  manifest,
  label: { en: en.label, fr: fr.label },
  land: "K",
  spec: { world: "ns", family: "lasttag" },
  strings: { en, fr },
  // A two-kind round has its own hints, which name the kind asked about.
  hint: (question, attempts) => {
    const { groups } = question["payload"] as { groups: unknown[] };
    return `hint.${groups.length > 1 ? "two." : ""}${Math.min(attempts, 3)}`;
  },
});
