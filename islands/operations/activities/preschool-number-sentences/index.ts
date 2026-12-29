import { defineWorldGame } from "../../../../shared/world-games/operon.js";

import manifest from "./activity.json";
import en from "./strings.en.json";
import fr from "./strings.fr.json";

// Operon Isles, K: Story Match Lines. The child links three shore stories to their number sentences.
export default defineWorldGame({
  manifest,
  label: { en: en.label, fr: fr.label },
  land: "K",
  spec: { world: "op", family: "storylines" },
  strings: { en, fr },
  hint: (question, attempts) => `hint.${question["promptKey"] === "storylines.after" ? "after" : "move"}.${String(Math.min(attempts, 3))}`,
});
