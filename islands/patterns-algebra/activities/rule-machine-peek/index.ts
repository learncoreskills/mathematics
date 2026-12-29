import { defineWorldGame } from "../../../../shared/world-games/patternia.js";

import manifest from "./activity.json";
import en from "./strings.en.json";
import fr from "./strings.fr.json";

// Patternia, G1: set the machine's rule so a flagged box gets its number, then extend the pattern to the last box.
const game = defineWorldGame({
  manifest,
  label: { en: en.label, fr: fr.label },
  land: "G1",
  spec: { world: "alg", family: "stepdial" },
  strings: { en, fr },
  hint: (_question, attempts) => `hint.${Math.min(attempts, 3)}`,
});

const ruleOf = (question: { correctId?: string }): string => (question.correctId ?? "").split(":")[0]!;

/** A session never asks the same rule twice in a row: a repeat is swapped for another seeded question. */
const createSession: typeof game.createSession = (tier, seed, opts) => {
  const session = game.createSession(tier, seed, opts);
  const questions: typeof session.questions = [];
  for (const [i, drawn] of session.questions.entries()) {
    const before = questions[i - 1];
    let question = drawn;
    for (let attempt = 1; before !== undefined && ruleOf(question) === ruleOf(before); attempt++) {
      question = game.generateQuestion(tier, (seed + i * 7919 + attempt * 104729) >>> 0);
    }
    questions.push(question);
  }
  return { ...session, questions };
};

export default { ...game, createSession };
