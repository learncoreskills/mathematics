import { defineWorldGame } from "../../../../shared/world-games/wayfinder.js";

import manifest from "./activity.json";
import en from "./strings.en.json";
import fr from "./strings.fr.json";

// Wayfinder Reach, K: drive a robot to Teddy; the presses become a note that a friend's robot follows.
export default defineWorldGame({
  manifest,
  label: { en: en.label, fr: fr.label },
  land: "K",
  spec: { world: "pos", family: "notedrive" },
  strings: { en, fr },
  hint: (_q, attempts) => `hint.${Math.min(3, attempts)}`,
});
