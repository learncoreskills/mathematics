import { defineWorldGame } from "../../../../shared/world-games/operon.js";

import manifest from "./activity.json";
import en from "./strings.en.json";
import fr from "./strings.fr.json";

// Operon Isles, K: Flash and Fill. Two groups of shells show and hide; the child fills a ten-frame with all of them.
export default defineWorldGame({
  manifest,
  label: { en: en.label, fr: fr.label },
  land: "K",
  spec: { world: "op", family: "shellflash" },
  strings: { en, fr },
  hint: (question, attempts) => {
    const { groups } = question["payload"] as { groups: { lid: boolean }[] };
    return attempts >= 3 ? "hint.3" : `hint.${groups[0]!.lid ? "lid" : ""}${String(attempts)}`;
  },
});
