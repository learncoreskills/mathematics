import { createRng } from "@learncoreskills/activity-kit";

import { defineWorldGame } from "../../../../shared/world-games/numeria.js";

import manifest from "./activity.json";
import en from "./strings.en.json";
import fr from "./strings.fr.json";

// Numeria, K: move each fruit into a basket while counting, then say how many are in it all together.
const game = defineWorldGame({
  manifest,
  label: { en: en.label, fr: fr.label },
  land: "K",
  spec: { world: "ns", family: "fruitbasket" },
  strings: { en, fr },
  hint: (_question, attempts) => `hint.${Math.min(attempts, 3)}`,
});

/** A session never asks for the same total two rounds running: such a round is drawn again. */
const createSession: typeof game.createSession = (...args) => {
  const session = game.createSession(...args);
  const rng = createRng(args[1] ^ 0x5f356495);
  const questions: typeof session.questions = [];
  for (const drawn of session.questions) {
    const before = questions[questions.length - 1]?.correctId;
    let question = drawn;
    while (question.correctId === before) question = game.generateQuestion(session.grade, Math.floor(rng() * 0xffffffff));
    questions.push(question);
  }
  return { ...session, questions };
};

export default { ...game, createSession };
