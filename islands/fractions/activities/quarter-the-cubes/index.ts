import { thirdsAndQuartersInTurn } from "../../../../shared/fractopia-games/buildPart.js";
import { defineFractopiaGame } from "../../../../shared/fractopia-games/defineGame.js";

import manifest from "./activity.json";
import en from "./strings.en.json";
import fr from "./strings.fr.json";

// Fractopia, G1: Build the Part. The child stacks sugar cubes into a tower holding the ordered third or quarter (or two
// thirds, three quarters) of the pile: first with the pile in columns, then sharing on plates, then from a loose heap.
export default defineFractopiaGame({
  manifest,
  label: { en: en.label, fr: fr.label },
  land: "G1",
  spec: { family: "buildPart" },
  strings: { en, fr },
  unique: thirdsAndQuartersInTurn(),
  hint: (question, attempts) => {
    const step = Math.min(attempts, 3);
    const { help } = question["payload"] as { help: string };
    return step === 2 ? `hint.2.${help}` : `hint.${step}`;
  },
});
