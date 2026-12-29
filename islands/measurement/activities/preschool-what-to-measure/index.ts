import { defineWorldGame } from "../../../../shared/world-games/metrovia.js";
import { jobStrings } from "../../../../shared/world-games/jobdocks.js";

import manifest from "./activity.json";
import en from "./strings.en.json";
import fr from "./strings.fr.json";

// Metrovia, K: harbour jobs. The child taps the measuring tool (length, weight, capacity) that each job needs.
export default defineWorldGame({
  manifest,
  label: { en: en.label, fr: fr.label },
  land: "K",
  spec: { world: "mea", family: "jobdocks" },
  strings: { en: { ...jobStrings("en"), ...en }, fr: { ...jobStrings("fr"), ...fr } },
  hint: (_q, attempts) => `hint.${Math.min(attempts, 3)}`,
});
