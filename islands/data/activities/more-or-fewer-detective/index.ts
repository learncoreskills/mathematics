import { defineWorldGame } from "../../../../shared/world-games/chartlands.js";

import manifest from "./activity.json";
import en from "./strings.en.json";
import fr from "./strings.fr.json";

// Chartlands, G1: Fib Detective. Read a graph, catch the false "how many more / fewer" claim and say it the true way.
export default defineWorldGame({
  manifest,
  label: { en: en.label, fr: fr.label },
  land: "G1",
  spec: { world: "dat", family: "fibfinder" },
  strings: { en, fr },
  hint: (q, attempts) => (attempts >= 3 ? "hint.3" : attempts === 2 ? "hint.2" : (q["payload"] as { style: string }).style === "bars" ? "hint.bars" : "hint.1"),
});
