import { defineWorldGame } from "../../../../shared/world-games/patternia.js";

import manifest from "./activity.json";
import en from "./strings.en.json";
import fr from "./strings.fr.json";

// Patternia, G1: a frog hops across Balance Bay; the child sets the missing hop (or landing pad) of `start + hop = flag`.
export default defineWorldGame({
  manifest,
  label: { en: en.label, fr: fr.label },
  land: "G1",
  spec: { world: "alg", family: "frogpond" },
  strings: { en, fr },
  // One three-step ladder per hidden number, and another for the open water where there are no pads to count.
  hint: (question, attempts) => {
    const { mode, pads } = question["payload"] as { mode: string; pads: string };
    return `hint.${pads === "none" ? "far-" : ""}${mode}.${Math.min(attempts, 3)}`;
  },
});
