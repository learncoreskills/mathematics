import { defineWorldGame } from "../../../../shared/world-games/numeria.js";

import manifest from "./activity.json";
import en from "./strings.en.json";
import fr from "./strings.fr.json";

// Numeria, K: the creek boat is too full; make animals hop off until exactly the asked number stays.
export default defineWorldGame({
  manifest,
  label: { en: en.label, fr: fr.label },
  land: "K",
  spec: { world: "ns", family: "boat" },
  strings: { en, fr },
  // The last hint names the number again; two kinds of animal need their own wording.
  hint: (question, attempts) => (attempts >= 3 && (question["vars"] as { a?: number }).a !== undefined ? "hint.3two" : `hint.${String(Math.min(attempts, 3))}`),
});
