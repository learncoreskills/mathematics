import { defineWorldGame } from "../../../../shared/world-games/patternia.js";
import { rewindNames, rewindTag } from "../../../../shared/world-games/rewind.js";

import manifest from "./activity.json";
import en from "./strings.en.json";
import fr from "./strings.fr.json";

// Patternia, K: a rhythm tape torn at both ends. The child mends the beats before and after the piece that is left, so a
// round of three (clap stomp stomp, or three different sounds) must be found and carried both ways (shared/world-games/rewind.ts).
export default defineWorldGame({
  manifest,
  label: { en: en.label, fr: fr.label },
  land: "K",
  spec: { world: "alg", family: "rewind" },
  strings: { en: { ...rewindNames("en"), ...en }, fr: { ...rewindNames("fr"), ...fr } },
  hint: (_question, attempts) => `hint.${Math.min(attempts, 3)}`,
  wrongReason: (question, answer) => {
    const row = (question["payload"] as { row: string[] }).row;
    const before = row.findIndex((id) => id !== "");
    const tag = rewindTag(
      row.filter((id) => id !== ""),
      before,
      String(question["correctId"]).split(","),
      answer.split(","),
    );
    return tag === undefined ? undefined : `reason.rw.${tag}`;
  },
});
