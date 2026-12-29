import { defineWorldGame } from "../../../../shared/world-games/mintopia.js";

import manifest from "./activity.json";
import en from "./strings.en.json";
import fr from "./strings.fr.json";

// Mintopia, K: the child pays for three toys with the very coin or note pictured on each price tag.
export default defineWorldGame({
  manifest,
  label: { en: en.label, fr: fr.label },
  land: "K",
  spec: { world: "mon", family: "coinShop" },
  strings: { en, fr },
  hint: (question, attempts) => (attempts >= 3 && question["promptKey"] === "coinShopRub" ? "hint.rubbing" : `hint.${Math.min(attempts, 3)}`),
});
