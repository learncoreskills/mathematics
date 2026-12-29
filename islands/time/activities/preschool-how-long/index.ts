import { defineWorldGame } from "../../../../shared/world-games/chronia.js";

import manifest from "./activity.json";
import en from "./strings.en.json";
import fr from "./strings.fr.json";

// Chronia, K: which of two everyday activities takes longer. Watch, then predict, then compare with a benchmark.
export default defineWorldGame({
  manifest,
  label: { en: en.label, fr: fr.label },
  land: "K",
  spec: { world: "tim", family: "howlong" },
  strings: { en, fr },
  hint: (question, attempts) => {
    const prompt = String(question["promptKey"]);
    const mode = prompt === "hlSort" ? "sort" : prompt.startsWith("hlWatch") ? "watch" : "think";
    return `hint.${mode}.${String(Math.min(attempts, 3))}`;
  },
});
