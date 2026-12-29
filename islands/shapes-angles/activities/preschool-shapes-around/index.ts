import { createRng, randInt } from "@learncoreskills/activity-kit";

import { defineWorldGame } from "../../../../shared/world-games/geomeria.js";

import manifest from "./activity.json";
import en from "./strings.en.json";
import fr from "./strings.fr.json";

// Geomeria, K: trace around one everyday thing, then pick the name of its shape for the album.
const game = defineWorldGame({
  manifest,
  label: { en: en.label, fr: fr.label },
  land: "K",
  spec: { world: "geo", family: "traceshape" },
  strings: { en, fr },
  hint: (question, attempts) => `${question["promptKey"] === "traceshape.solid" ? "hint.solid" : "hint"}.${Math.min(attempts, 3)}`,
});

type Question = ReturnType<typeof game.generateQuestion>;

const artOf = (q: Question): string => (q["payload"] as { art: string }).art;

/**
 * A session mixes its questions: every shape of the tier comes up before one returns, new things are preferred,
 * and neither the same shape nor the same thing ever comes twice in a row.
 */
const createSession: typeof game.createSession = (tier, seed, opts) => {
  const plain = game.createSession(tier, seed, opts);
  const rng = createRng(seed);
  const shapes = tier === 1 ? 4 : 5;
  const questions: Question[] = [];
  const seen = new Set<string>();
  const round = new Set<string>();
  while (questions.length < plain.questions.length) {
    const last = questions.at(-1);
    let fresh: Question | undefined;
    let due: Question | undefined;
    let spare: Question | undefined;
    for (let attempt = 0; attempt < 200 && fresh === undefined; attempt++) {
      // A shape's things can all be used up, so the hunt for a new one is short once a due shape is in hand.
      if (due !== undefined && attempt >= 30) break;
      const q = game.generateQuestion(tier, randInt(rng, 0, 0xfffffffe));
      if (last !== undefined && (q.correctId === last.correctId || artOf(q) === artOf(last))) continue;
      spare ??= q;
      if (round.has(q.correctId!)) continue;
      due ??= q;
      if (!seen.has(artOf(q))) fresh = q;
    }
    const next = (fresh ?? due ?? spare)!;
    questions.push(next);
    seen.add(artOf(next));
    round.add(next.correctId!);
    if (round.size === shapes) round.clear();
  }
  return { grade: plain.grade, questions };
};

export default { ...game, createSession };
