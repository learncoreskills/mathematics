import { defineWorldGame } from "../../../../shared/world-games/patternia.js";
import { lightNames } from "../../../../shared/world-games/lights.js";

import manifest from "./activity.json";
import en from "./strings.en.json";
import fr from "./strings.fr.json";

// Patternia, K: the band's AB beat goes on into dark spots on the stage; light every spot where one instrument will
// play (shared/world-games/lights.ts).
export default defineWorldGame({
  manifest,
  label: { en: en.label, fr: fr.label },
  land: "K",
  spec: { world: "alg", family: "lights" },
  strings: { en: { ...lightNames("en"), ...en }, fr: { ...lightNames("fr"), ...fr } },
  hint: (_question, attempts) => `hint.${Math.min(attempts, 3)}`,
});
