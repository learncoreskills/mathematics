import { defineWorldGame } from "../../../../shared/world-games/chartlands.js";

import manifest from "./activity.json";
import en from "./strings.en.json";
import fr from "./strings.fr.json";

const hasNot = (question: Record<string, unknown>): boolean => (question["payload"] as { negation: boolean }).negation;

// Chartlands, G1: invent a sorting rule for some kites, sort them into two hoops and sign each hoop with the rule.
export default defineWorldGame({
  manifest,
  label: { en: en.label, fr: fr.label },
  land: "G1",
  spec: { world: "dat", family: "ownrule" },
  strings: { en, fr },
  // The youngest tier has no "not" signs, so its advice never mentions them.
  hint: (question, attempts) => (attempts >= 3 && !hasNot(question) ? "hint.plain" : `hint.${Math.min(attempts, 3)}`),
  wrongReason: (question, answer) => (answer === "sign" && !hasNot(question) ? "reason.signPlain" : undefined),
});
