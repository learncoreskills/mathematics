import { defineWorldGame } from "../../../../shared/world-games/wayfinder.js";

import manifest from "./activity.json";
import en from "./strings.en.json";
import fr from "./strings.fr.json";

// Dance Maker (Wayfinder Reach, K): copy a ghost robot's dance by lining up movement words.
export default defineWorldGame({
  manifest,
  label: { en: en.label, fr: fr.label },
  land: "K",
  spec: { world: "pos", family: "dancemaker" },
  strings: { en, fr },
  hint: (_q, attempts) => `hint.${Math.min(3, attempts)}`,
});
