import { defineWorldGame } from "../../../../shared/world-games/chartlands.js";

import manifest from "./activity.json";
import en from "./strings.en.json";
import fr from "./strings.fr.json";

// Chartlands, G1, "Even Rows": lift pictures off a pictogram row until two rows match; the lifted ones are how many
// more or fewer.
export default defineWorldGame({
  manifest,
  label: { en: en.label, fr: fr.label },
  land: "G1",
  spec: { world: "dat", family: "rowseven" },
  strings: { en, fr },
  hint: (q, attempts) => `hint.${String(q["promptKey"]).startsWith("reFind") ? "find." : ""}${Math.min(attempts, 3)}`,
});
