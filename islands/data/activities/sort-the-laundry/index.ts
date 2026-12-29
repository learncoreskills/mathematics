import { defineWorldGame } from "../../../../shared/world-games/chartlands.js";

import manifest from "./activity.json";
import en from "./strings.en.json";
import fr from "./strings.fr.json";

// Chartlands, K, Laundry Line Switch: washing rides a belt to a fork with a lever that stays where it is left. The
// child points the lever, then rolls the belt: the front piece goes the way the lever points, so the lever must be
// set BEFORE the piece rolls and only changed when the next piece goes the other way. Tier 3 changes the sign (the
// sorting look) half way through the shift (shared/world-games/laundry.ts).
export default defineWorldGame({
  manifest,
  label: { en: en.label, fr: fr.label },
  land: "K",
  spec: { world: "dat", family: "laundry" },
  strings: { en, fr },
  hint: (_question, attempts) => `hint.${Math.min(attempts, 3)}`,
});
