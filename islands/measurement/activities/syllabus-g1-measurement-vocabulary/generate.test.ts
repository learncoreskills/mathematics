import { runConformance } from "@learncoreskills/activity-kit";
import { describe, expect, it } from "vitest";

import { FILL_EIGHTHS, type FibCard } from "../../../../shared/world-games/fibfact";
import activity from "./index";

/** Works out from the sentence and the picture's numbers alone whether the parrot tells the truth. */
function isFact(card: FibCard): boolean {
  const [, , topic, word, subject] = card.says.split(".");
  if (topic === "bottle" || topic === "bucket") return card.values[0] === FILL_EIGHTHS[word as keyof typeof FILL_EIGHTHS];
  const at = ["r", "b", "y"].indexOf(subject!);
  const mine = card.values[at]!;
  if (word === "most") return mine === Math.max(...card.values);
  if (word === "least") return mine === Math.min(...card.values);
  const other = card.values[1 - at]!;
  return word === "more" ? mine > other : word === "less" ? mine < other : mine === other;
}

const cardsOf = (tier: number, seed: number): FibCard[] => (activity.generateQuestion(tier, seed)["payload"] as { cards: FibCard[] }).cards;

describe("syllabus-g1-measurement-vocabulary", () => {
  it("passes conformance", () => {
    expect(runConformance(activity, { folderName: "syllabus-g1-measurement-vocabulary" }).failures).toEqual([]);
  });

  it("has the right stamps for every seed, and stamping everything the same is never right", () => {
    for (const tier of [1, 2, 3]) {
      for (let seed = 1; seed <= 200; seed++) {
        const q = activity.generateQuestion(tier, seed);
        const cards = cardsOf(tier, seed);
        const right = cards.map((c) => (isFact(c) ? "fact" : "fib"));
        expect(q.correctId).toBe(right.join(","));
        expect(new Set(right).size).toBe(2);
        expect(cards).toHaveLength(tier === 1 ? 3 : 4);
        expect(cards.filter((c) => c.topic === "fill")).toHaveLength(1);
        for (const c of cards) {
          expect(c.values.every((v) => Number.isInteger(v) && v >= 0 && v <= 10)).toBe(true);
          if (c.topic === "amount") expect(c.values.every((v) => v >= 1 && v <= 8)).toBe(true);
          // Only the top tier compares three things.
          if (tier < 3) expect(c.values.length).toBeLessThan(3);
        }
      }
    }
  });

  it("uses every word of its tier", () => {
    const words = (tier: number): Set<string> => new Set(Array.from({ length: 300 }, (_, i) => cardsOf(tier, i + 1)).flat().map((c) => c.says.split(".")[3]!));
    expect([...words(1)].sort()).toEqual(["empty", "full", "half", "less", "more"]);
    expect([...words(2)].sort()).toEqual(["empty", "full", "half", "less", "more", "same"]);
    expect([...words(3)].sort()).toEqual(["almostEmpty", "almostFull", "empty", "full", "half", "least", "less", "more", "most", "same"]);
  });

  it("writes every sentence in English and French", () => {
    for (const tier of [1, 2, 3]) {
      for (let seed = 1; seed <= 100; seed++) {
        const q = activity.generateQuestion(tier, seed);
        for (const lang of ["en", "fr"] as const) {
          const shown = JSON.stringify(activity.toPresentation!(q, lang).presentation);
          expect(shown).not.toContain("§");
          expect(shown).not.toContain("undefined");
        }
      }
    }
  });
});
