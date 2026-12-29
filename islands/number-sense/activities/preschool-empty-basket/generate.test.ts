import { runConformance } from "@learncoreskills/activity-kit";
import { describe, expect, it } from "vitest";

import activity from "./index";

type Scene = { apples: number; pears: number; eats: number; ask: "apple" | "pear" | "banana" };

function roll(tier: number, seed: number) {
  const q = activity.generateQuestion(tier, seed);
  const scene = activity.toPresentation!(q, "en").presentation.scene as unknown as Scene;
  return { q, scene };
}

/** What is in the basket, of the fruit asked about, once the hedgehog is full. */
const inBasket = (s: Scene): number => (s.ask === "apple" ? s.apples - s.eats : s.ask === "pear" ? s.pears : 0);

describe("preschool-empty-basket", () => {
  it("passes conformance", () => {
    expect(runConformance(activity, { folderName: "preschool-empty-basket" }).failures).toEqual([]);
  });

  it("accepts exactly the number of asked fruit left in the basket", () => {
    for (const tier of [1, 2, 3]) {
      for (let seed = 1; seed <= 200; seed++) {
        const { q, scene } = roll(tier, seed);
        expect(scene.eats).toBeGreaterThanOrEqual(0);
        expect(scene.eats).toBeLessThanOrEqual(scene.apples);
        expect(activity.validateAnswer(q, String(inBasket(scene))).correct).toBe(true);
        expect(activity.validateAnswer(q, String(inBasket(scene) + 1)).correct).toBe(false);
      }
    }
  });

  it("often answers zero, but never so often that always saying zero works", () => {
    for (const tier of [1, 2, 3]) {
      const answers = Array.from({ length: 300 }, (_, i) => inBasket(roll(tier, i + 1).scene));
      const zeros = answers.filter((n) => n === 0).length;
      expect(zeros).toBeGreaterThan(75);
      expect(zeros).toBeLessThan(165);
      expect(new Set(answers).size).toBe(tier === 3 ? 5 : tier === 2 ? 5 : 4);
    }
  });

  it("adds pears at tier 2 and asks about other fruit, bananas included, at tier 3", () => {
    const asked = new Set<string>();
    for (let seed = 1; seed <= 100; seed++) {
      expect(roll(1, seed).scene.pears).toBe(0);
      expect(roll(2, seed).scene.pears).toBeGreaterThan(0);
      asked.add(roll(3, seed).scene.ask);
    }
    expect([...asked].sort()).toEqual(["apple", "banana", "pear"]);
  });

  it("has a question in English and French", () => {
    for (let seed = 1; seed <= 30; seed++) {
      const q = activity.generateQuestion(3, seed);
      for (const lang of ["en", "fr"] as const) {
        const shown = JSON.stringify(activity.toPresentation!(q, lang).presentation);
        expect(shown).toContain(lang === "en" ? "Feed the hedgehog." : "Nourris le hérisson.");
        expect(shown).not.toContain("q.emptybasket");
        expect(shown).not.toContain("§");
      }
    }
  });
});
