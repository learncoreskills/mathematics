import { defineFractopiaGame } from "../../../../shared/fractopia-games/defineGame.js";

import manifest from "./activity.json";
import en from "./strings.en.json";
import fr from "./strings.fr.json";

// Fractopia, G1: Look-Alike Cuts. Square cakes are cut in many ways; the child sorts them into halves, thirds and
// quarters. Later, some cuts are not equal, and some equal shares are turned or bent, so they are harder to match.
export default defineFractopiaGame({
  manifest,
  label: { en: en.label, fr: fr.label },
  land: "G1",
  spec: { family: "shareSort" },
  strings: { en, fr },
  // Tier 1 only has equal cuts, so its hints are about counting and naming.
  hint: (question, attempts) => {
    const { bins } = question["payload"] as { bins: string[] };
    return bins.includes("n") ? `hint.${attempts}_equal` : `hint.${attempts}`;
  },
});
