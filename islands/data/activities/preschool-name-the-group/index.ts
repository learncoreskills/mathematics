import { defineWorldGame } from "../../../../shared/world-games/chartlands.js";

import manifest from "./activity.json";
import en from "./strings.en.json";
import fr from "./strings.fr.json";

// Chartlands, K, Sorting Square: Sign Painter. A pen of survey animals share something, and the child hangs up the picture
// sign that says what ALL of them have in common (shared/world-games/signs.ts).
export default defineWorldGame({
  manifest,
  label: { en: en.label, fr: fr.label },
  land: "K",
  spec: { world: "dat", family: "signs" },
  strings: { en, fr },
  hint: (question, attempts) => (question["promptKey"] === "signTwo" && attempts >= 2 ? "hint.two" : `hint.${Math.min(attempts, 3)}`),
});
