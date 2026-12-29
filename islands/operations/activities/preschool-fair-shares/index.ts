import { defineWorldGame } from "../../../../shared/world-games/operon.js";

import manifest from "./activity.json";
import en from "./strings.en.json";
import fr from "./strings.fr.json";

// Operon Isles, K: Fair or Not Fair? The island friends have shared fruit and cakes out. The child inspects 3 or 4 finished
// shares (fruit on plates, a cake cut in pieces, a round cake handed out in slices, a slanting cut) and stamps each one
// fair or not fair, then checks all the stamps at once.
export default defineWorldGame({
  manifest,
  label: { en: en.label, fr: fr.label },
  land: "K",
  spec: { world: "op", family: "fairstamp" },
  strings: { en, fr },
  hint: (question, attempts) => `hint.${String(question["promptKey"]).split(".")[1] ?? "t1"}.${String(Math.min(3, Math.max(1, attempts)))}`,
});
