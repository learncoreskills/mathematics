import { defineWorldGame } from "../../../../shared/world-games/proportia.js";

import manifest from "./activity.json";
import en from "./strings.en.json";
import fr from "./strings.fr.json";

// Proportia, G3: a mini-game whose numbers are rolled fresh from the seeded rng for every question.
export default defineWorldGame({
  manifest,
  label: { en: en.label, fr: fr.label },
  land: "G3",
  spec: { world: "rp", family: "decimal", kind: "add", places: 1, ctx: "measure" },
});
