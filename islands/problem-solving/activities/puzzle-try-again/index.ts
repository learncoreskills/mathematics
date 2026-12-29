import { defineWorldGame } from "../../../../shared/world-games/puzzleton.js";

import manifest from "./activity.json";
import en from "./strings.en.json";
import fr from "./strings.fr.json";

const GROUPS: Record<string, string> = { spot: "spot", turn: "turn", stay: "both", move: "both", flipstay: "flip", flipmove: "flip" };
const groupOf = (payload: unknown): string => GROUPS[(payload as { case: string }).case]!;

// Puzzleton, K: a puzzle piece did not fit; turn it, flip it or try another hole until it does.
export default defineWorldGame({
  manifest,
  label: { en: en.label, fr: fr.label },
  land: "K",
  spec: { world: "psr", family: "wontFit" },
  strings: { en, fr },
  hint: (question, attempts) => `hint.${groupOf(question["payload"])}.${String(Math.min(attempts, 3))}`,
  wrongReason: (question) => `reason.same.${groupOf(question["payload"])}`,
});
