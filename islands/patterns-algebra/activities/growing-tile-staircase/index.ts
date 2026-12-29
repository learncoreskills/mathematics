import { defineWorldGame } from "../../../../shared/world-games/patternia.js";

import manifest from "./activity.json";
import en from "./strings.en.json";
import fr from "./strings.fr.json";

const { label: labelEn, ...stringsEn } = en;
const { label: labelFr, ...stringsFr } = fr;

// Patternia, G1: build a later step of a growing tile shape, then say how many tiles each step adds.
export default defineWorldGame({
  manifest,
  label: { en: labelEn, fr: labelFr },
  land: "G1",
  spec: { world: "alg", family: "growtiles" },
  strings: { en: stringsEn, fr: stringsFr },
  hint: (_question, attempts) => `hint.${Math.min(attempts, 3)}`,
});
