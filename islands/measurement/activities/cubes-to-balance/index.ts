import { defineWorldGame } from "../../../../shared/world-games/metrovia.js";

import manifest from "./activity.json";
import en from "./strings.en.json";
import fr from "./strings.fr.json";

// Metrovia, G1: load identical cubes onto a balance until it is level with the object, then say its mass in cubes.
export default defineWorldGame({
  manifest,
  label: { en: en.label, fr: fr.label },
  land: "G1",
  spec: { world: "mea", family: "cubebalance" },
  strings: { en, fr },
});
