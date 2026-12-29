import { defineWorldGame } from "../../../../shared/world-games/zoomia.js";

import manifest from "./activity.json";
import en from "./strings.en.json";
import fr from "./strings.fr.json";

// Zoomia, G1: Turbo Hopscotch. Split the number being added so hop 1 stops on the next ten, then hop the rest.
export default defineWorldGame({
  manifest,
  label: { en: en.label, fr: fr.label },
  land: "G1",
  spec: { world: "fl", family: "hopsplit" },
  strings: { en, fr },
  hint: (_question, attempts) => `hint.${Math.min(attempts, 3)}`,
});
