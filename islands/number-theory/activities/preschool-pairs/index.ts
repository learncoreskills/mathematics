import { defineWorldGame } from "../../../../shared/world-games/primoria.js";

import manifest from "./activity.json";
import en from "./strings.en.json";
import fr from "./strings.fr.json";

// Primoria, K: give every cave creature a partner by adding or sending home creatures, and name the pairs.
export default defineWorldGame({
  manifest,
  label: { en: en.label, fr: fr.label },
  land: "K",
  spec: { world: "nt", family: "fixpairs" },
  strings: { en, fr },
  hint: (question, attempts) => `hint.${String((question["payload"] as { mode: string }).mode)}.${String(attempts)}`,
});
