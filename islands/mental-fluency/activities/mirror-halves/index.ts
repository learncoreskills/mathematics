import { defineWorldGame } from "../../../../shared/world-games/zoomia.js";

import manifest from "./activity.json";
import en from "./strings.en.json";
import fr from "./strings.fr.json";

// Zoomia, K: Share the Stars. The child moves a bar to put half of a flag's stars on each side, then says the half.
const game = defineWorldGame({
  manifest,
  label: { en: en.label, fr: fr.label },
  land: "K",
  spec: { world: "fl", family: "foldflag" },
  strings: { en, fr },
  hint: (_question, attempts) => `hint.${Math.min(attempts, 3)}`,
});

/** The star totals of each tier, taken in turn by seed, so one question never has the total of the one before. */
const TOTALS = [
  [8, 4, 10, 6],
  [12, 10, 14],
  [16, 20, 14, 18],
];

type Tier = Parameters<typeof game.generateQuestion>[0];

export default {
  ...game,
  generateQuestion(tier: Tier, seed: number): ReturnType<typeof game.generateQuestion> {
    const totals = TOTALS[Math.min(Math.max(Number(tier), 1), TOTALS.length) - 1]!;
    const total = totals[Math.abs(seed) % totals.length];
    const first = game.generateQuestion(tier, seed);
    // Roll further seeded questions until one has this total; the star layout comes with it.
    let found = first;
    for (let k = 1; (found["vars"] as { n: number }).n !== total && k <= 500; k++) {
      found = game.generateQuestion(tier, seed + k * 100_003);
    }
    // Everything about the sum comes from the roll found; the question keeps its own identity.
    return { ...found, id: first.id, ...(first.idPart !== undefined && { idPart: first.idPart }) };
  },
};
