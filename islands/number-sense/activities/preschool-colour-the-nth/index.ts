import { defineWorldGame } from "../../../../shared/world-games/numeria.js";

import manifest from "./activity.json";
import en from "./strings.en.json";
import fr from "./strings.fr.json";

// Numeria, K: the child paints boats on Counting Creek: one place counted from the flag (1st to 5th, last) or a
// number of boats, so that "the 3rd" and "3" ask for different things.
export default defineWorldGame({
  manifest,
  label: { en: en.label, fr: fr.label },
  land: "K",
  spec: { world: "ns", family: "paintboats" },
  strings: { en, fr },
  hint: (question, attempts) => {
    const prompt = question["promptKey"];
    const last = (question["vars"] as Record<string, unknown>)["$ord"] === "cn.ord.last";
    const kind = prompt === "paintMany" ? "amount." : prompt !== "paintPlace" ? "two." : last && attempts >= 3 ? "last." : "";
    return `hint.${kind}${String(Math.min(3, attempts))}`;
  },
});
