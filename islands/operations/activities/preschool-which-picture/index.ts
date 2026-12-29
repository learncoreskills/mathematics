import { defineWorldGame } from "../../../../shared/world-games/operon.js";

import manifest from "./activity.json";
import en from "./strings.en.json";
import fr from "./strings.fr.json";

// Operon Isles, K: Which Picture Fits? A sign shines on the sky gate and the child lights every bird picture that fits it.
export default defineWorldGame({
  manifest,
  label: { en: en.label, fr: fr.label },
  land: "K",
  spec: { world: "op", family: "skygate" },
  strings: { en, fr },
  hint: (question, attempts) => `hint.${(question["payload"] as { mode: string }).mode}.${String(Math.min(attempts, 3))}`,
});
