import { defineActivity, randInt } from "@learncoreskills/activity-kit";

import manifest from "./activity.json";
import en from "./strings.en.json";
import fr from "./strings.fr.json";

type Definition = Parameters<typeof defineActivity>[0];

const SUBJECT_EMOJI = ["🐱", "🐶", "⭐", "🧸"];
const OBJECT_EMOJI = ["📦", "🪑", "🛏️", "🌳"];
const POSITIONS = ["on", "under", "behind", "between", "next-to"];

/** A simple, deterministic text "scene": layout alone hints at the relationship. */
function buildScene(position: string, subject: string, a: string, b: string): string {
  switch (position) {
    case "on":
      return `${subject}\n${a}`;
    case "under":
      return `${a}\n${subject}`;
    case "behind":
      return `${a}${subject}`;
    case "next-to":
      return `${subject}  ${a}`;
    default:
      return `${a}  ${subject}  ${b}`;
  }
}

export default defineActivity({
  // The JSON import types `format` as string; defineActivity validates the manifest when it is defined.
  manifest: manifest as Definition["manifest"],
  strings: { en, fr },
  generate(_tier, rng) {
    const position = POSITIONS[randInt(rng, 0, POSITIONS.length - 1)]!;
    const subject = randInt(rng, 0, SUBJECT_EMOJI.length - 1);
    const objectA = randInt(rng, 0, OBJECT_EMOJI.length - 1);
    let objectB = randInt(rng, 0, OBJECT_EMOJI.length - 1);
    while (objectB === objectA) objectB = randInt(rng, 0, OBJECT_EMOJI.length - 1);
    return {
      position,
      subject,
      objectA,
      objectB,
      optionIds: POSITIONS.map((p) => `position-${p}`),
      correctId: `position-${position}`,
    };
  },
  present(question, t) {
    const subject = question.subject as number;
    const scene = buildScene(
      question.position as string,
      SUBJECT_EMOJI[subject]!,
      OBJECT_EMOJI[question.objectA as number]!,
      OBJECT_EMOJI[question.objectB as number]!,
    );
    return {
      prompt: t("prompt", { scene, subject: t(`subject.${String(subject)}`) }),
      options: question.optionIds!.map((id) => ({ id, label: t(`position.${id.slice("position-".length)}`) })),
    };
  },
});
