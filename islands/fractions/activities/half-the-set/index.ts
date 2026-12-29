import { defineFractopiaGame } from "../../../../shared/fractopia-games/defineGame.js";
import { noTotalTwiceRunning } from "../../../../shared/fractopia-games/missingPlate.js";

import manifest from "./activity.json";
import en from "./strings.en.json";
import fr from "./strings.fr.json";

// Fractopia, K: The Missing Plate. One friend has half of the snacks; the child gives the other friend the other half.
export default defineFractopiaGame({
  manifest,
  label: { en: en.label, fr: fr.label },
  land: "K",
  spec: { family: "missingPlate" },
  strings: { en, fr },
  unique: noTotalTwiceRunning(),
  hint: (question, attempts) => (question["promptKey"] === "plateLid" ? `hint.lid${attempts}` : `hint.${attempts}`),
});
