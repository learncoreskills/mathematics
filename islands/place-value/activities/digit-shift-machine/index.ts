import { defineWorldGame } from "../../../../shared/world-games/blockopolis.js";

import manifest from "./activity.json";
import en from "./strings.en.json";
import fr from "./strings.fr.json";

// Blockopolis, G5: a mini-game whose numbers are rolled fresh from the seeded rng for every question.
export default defineWorldGame({
  manifest,
  label: { en: en.label, fr: fr.label },
  land: "G5",
  spec: { world: "pv", family: "shift", ops: ["mul", "div"], factors: [10, 100, 1000], ui: "pick", decimals: true },
});
