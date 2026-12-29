import { defineWorldGame } from "../../../../shared/world-games/operon.js";

import manifest from "./activity.json";
import en from "./strings.en.json";
import fr from "./strings.fr.json";

// Operon Isles, K: Tide Takes Crabs. A wave carries some crabs out to sea; the child says how many are left.
export default defineWorldGame({
  manifest,
  label: { en: en.label, fr: fr.label },
  land: "K",
  spec: { world: "op", family: "tidecrabs" },
  strings: { en, fr },
  hint: (question, attempts) => {
    const { mode } = question["payload"] as { mode: string };
    return attempts >= 3 ? "hint.3" : `hint.${mode}${String(attempts)}`;
  },
});
