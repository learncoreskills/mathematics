import { defineWorldGame } from "../../../../shared/world-games/blockopolis.js";

import manifest from "./activity.json";
import en from "./strings.en.json";
import fr from "./strings.fr.json";

// Blockopolis, K: ten windows flash for a moment, then the child tells how many were lit and how many were dark.
export default defineWorldGame({
  manifest,
  label: { en: en.label, fr: fr.label },
  land: "K",
  spec: { world: "pv", family: "tellflash" },
  strings: { en, fr },
});
