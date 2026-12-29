import { defineWorldGame } from "../../../../shared/world-games/blockopolis.js";

import manifest from "./activity.json";
import en from "./strings.en.json";
import fr from "./strings.fr.json";

// Blockopolis, K: a ten-frame partly behind a shutter; the child builds the hidden part, then opens the shutter.
const game = defineWorldGame({
  manifest,
  label: { en: en.label, fr: fr.label },
  land: "K",
  spec: { world: "pv", family: "shutter" },
  strings: { en, fr },
  hint: (_question, attempts) => `hint.${String(Math.min(attempts, 3))}`,
});

/** What the child has to work out: the whole and the part in view. */
const split = (q: ReturnType<typeof game.generateQuestion>): string => {
  const { whole, seen } = q["payload"] as { whole: number; seen: number };
  return `${String(whole)}-${String(seen)}`;
};

/** A session never repeats either of its last two splits, so an answer cannot be replayed from memory. */
function createSession(...args: Parameters<typeof game.createSession>): ReturnType<typeof game.createSession> {
  const session = game.createSession(...args);
  const questions: typeof session.questions = [];
  for (const [i, first] of session.questions.entries()) {
    const recent = questions.slice(-2).map(split);
    let question = first;
    for (let k = 1; recent.includes(split(question)); k++) question = game.generateQuestion(session.grade, args[1] + i * 1009 + k * 100_003);
    questions.push(question);
  }
  return { ...session, questions };
}

export default { ...game, createSession };
