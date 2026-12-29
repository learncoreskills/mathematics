import { defineWorldGame } from "../../../../shared/world-games/wayfinder.js";

import manifest from "./activity.json";
import en from "./strings.en.json";
import fr from "./strings.fr.json";

// Move Match (Wayfinder Reach, K): a seal swims by a rock and the child names the swim with two movement words.
export default defineWorldGame({
  manifest,
  label: { en: en.label, fr: fr.label },
  land: "K",
  spec: { world: "pos", family: "sealswim" },
  strings: { en, fr },
  hint: (_q, attempts) => `hint.${Math.min(3, attempts)}`,
});
