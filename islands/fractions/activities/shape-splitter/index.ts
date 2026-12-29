import { defineFractopiaGame } from "../../../../shared/fractopia-games/defineGame.js";
import { noCutTwiceRunning } from "../../../../shared/fractopia-games/lineCutter.js";

import manifest from "./activity.json";
import en from "./strings.en.json";
import fr from "./strings.fr.json";

// Fractopia, G1: Line Cutter. The child puts knife lines on a sandwich or a pizza to make equal shares.
export default defineFractopiaGame({
  manifest,
  label: { en: en.label, fr: fr.label },
  land: "G1",
  spec: { family: "lineCutter" },
  strings: { en, fr },
  unique: noCutTwiceRunning(),
  // The last hint depends on whether the food is marked in squares.
  hint: (question, attempts) => (attempts < 3 ? `hint.${attempts}` : (question["payload"] as { mode: string }).mode === "plain" ? "hint.3_plain" : "hint.3_squares"),
});
