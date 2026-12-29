import { defineWorldGame } from "../../../../shared/world-games/mintopia.js";
import type { ShopCustomer } from "../../../../shared/world-games/shopkeeper.js";

import manifest from "./activity.json";
import en from "./strings.en.json";
import fr from "./strings.fr.json";

// Mintopia, K: the child keeps a shop and hands over one toy for each coin or note a friend pays with.
export default defineWorldGame({
  manifest,
  label: { en: en.label, fr: fr.label },
  land: "K",
  spec: { world: "mon", family: "shopkeeper" },
  strings: { en, fr },
  hint: (question, attempts) => {
    if (attempts < 3) return `hint.${attempts}`;
    const { customers } = question["payload"] as { customers: ShopCustomer[] };
    const junk = customers.some((c) => c.hand.some((t) => t !== "coin" && t !== "note"));
    return junk ? "hint.junk" : "hint.3";
  },
});
