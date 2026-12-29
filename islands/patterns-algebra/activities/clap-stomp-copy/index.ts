import { defineWorldGame } from "../../../../shared/world-games/patternia.js";
import { echoNames } from "../../../../shared/world-games/echo.js";

import manifest from "./activity.json";
import en from "./strings.en.json";
import fr from "./strings.fr.json";

// Patternia, K: echo an AB beat by tapping the next sounds on the pads (shared/world-games/echo.ts).
export default defineWorldGame({
  manifest,
  label: { en: en.label, fr: fr.label },
  land: "K",
  spec: { world: "alg", family: "echo" },
  strings: { en: { ...echoNames("en"), ...en }, fr: { ...echoNames("fr"), ...fr } },
  hint: (_question, attempts) => `hint.${Math.min(attempts, 3)}`,
});
