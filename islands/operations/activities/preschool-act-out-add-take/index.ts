import { defineWorldGame } from "../../../../shared/world-games/operon.js";

import manifest from "./activity.json";
import en from "./strings.en.json";
import fr from "./strings.fr.json";

// Operon Isles, K: the child acts out a join story by bringing animals ashore, then says how many there are.
export default defineWorldGame({
  manifest,
  label: { en: en.label, fr: fr.label },
  land: "K",
  spec: { world: "op", family: "ashore" },
  strings: { en, fr },
  hint: (question, attempts) => {
    const hidden = (question["payload"] as { hidden: boolean }).hidden;
    return attempts >= 3 ? `hint.3` : attempts === 2 && hidden ? "hint.under" : `hint.${String(attempts)}`;
  },
});
