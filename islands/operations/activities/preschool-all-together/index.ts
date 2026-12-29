import { defineWorldGame } from "../../../../shared/world-games/operon.js";

import manifest from "./activity.json";
import en from "./strings.en.json";
import fr from "./strings.fr.json";

// Operon Isles, K: the child acts out a join story by pushing whole piles of coconuts onto one raft.
export default defineWorldGame({
  manifest,
  label: { en: en.label, fr: fr.label },
  land: "K",
  spec: { world: "op", family: "coconutraft" },
  strings: { en, fr },
  hint: (question, attempts) => {
    const held = (question["payload"] as { stage: string }).stage === "hold";
    return attempts >= 3 ? "hint.3" : `hint.${held ? "hold" : ""}${String(attempts)}`;
  },
});
