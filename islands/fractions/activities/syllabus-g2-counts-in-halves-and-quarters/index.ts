import { defineFractopiaGame } from "../../../../shared/fractopia-games/defineGame.js";

import manifest from "./activity.json";
import en from "./strings.en.json";
import fr from "./strings.fr.json";

// Fractopia, G1: Signs on the Shore. The child puts the missing number signs back on a boardwalk that counts in
// halves or quarters.
export default defineFractopiaGame({
  manifest,
  label: { en: en.label, fr: fr.label },
  land: "G1",
  spec: { family: "trackLabels" },
  strings: { en, fr },
  // A session never shows the same track twice.
  unique: (question) => JSON.stringify((question["payload"] as { posts: unknown }).posts),
  // When the step is not told, the hints help to find it.
  hint: (question, attempts) => `hint.${question["promptKey"] === "trackFind" ? "find." : ""}${Math.min(attempts, 3)}`,
});
