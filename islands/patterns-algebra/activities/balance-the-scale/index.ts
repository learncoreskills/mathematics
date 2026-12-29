import { defineWorldGame } from "../../../../shared/world-games/patternia.js";

import manifest from "./activity.json";
import en from "./strings.en.json";
import fr from "./strings.fr.json";

// Patternia, G1 (Balance Bay): load a locked harbour scale until both pans weigh the same, then let it go.
export default defineWorldGame({
  manifest,
  label: { en: en.label, fr: fr.label },
  land: "G1",
  spec: { world: "alg", family: "harbour" },
  strings: { en, fr },
  hint: (_question, attempts) => (attempts < 1 ? undefined : `hint.${Math.min(attempts, 3)}`),
});
