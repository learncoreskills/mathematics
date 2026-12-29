import { runConformance } from "@learncoreskills/activity-kit";
import { describe, expect, it } from "vitest";

import activity from "./index";

describe("fact-flash-cards", () => {
  it("passes conformance", () => {
    expect(runConformance(activity, { folderName: "fact-flash-cards" }).failures).toEqual([]);
  });

  it("accepts its own correct answer and refuses a wrong one", () => {
    for (const tier of activity.manifest.tiers as number[]) {
      for (let seed = 1; seed <= 12; seed++) {
        const q = activity.generateQuestion(tier, seed);
        const { correctAnswer } = activity.toPresentation!(q, "en");
        expect(activity.validateAnswer(q, correctAnswer).correct).toBe(true);
        expect(activity.validateAnswer(q, "not-an-answer").correct).toBe(false);
      }
    }
  });

  it("deals facts within 10 whose answers it judges right, mixing + and −", () => {
    for (const tier of activity.manifest.tiers as number[]) {
      const top = tier === 1 ? 5 : 10;
      for (let seed = 1; seed <= 200; seed++) {
        const q = activity.generateQuestion(tier, seed);
        const cards = (q["payload"] as { cards: { a: number; b: number; add: boolean }[] }).cards;
        const answers = cards.map((c) => (c.add ? c.a + c.b : c.a - c.b));
        expect(cards).toHaveLength(tier === 3 ? 4 : 3);
        expect(q.correctId).toBe(answers.join(","));
        expect(new Set(answers).size).toBe(cards.length);
        expect(new Set(cards.map((c) => c.add)).size).toBe(2);
        for (const [i, c] of cards.entries()) {
          expect(Math.max(c.a, c.b, answers[i]!)).toBeLessThanOrEqual(top);
          expect(Math.min(c.a, c.b, answers[i]!)).toBeGreaterThanOrEqual(1);
        }
        const ids = q["optionIds"] as string[];
        expect(new Set(ids).size).toBe(ids.length);
      }
    }
  });

  it("speaks English and French and rolls new numbers for new seeds", () => {
    const shown = new Set<string>();
    for (let seed = 1; seed <= 30; seed++) {
      const q = activity.generateQuestion(1, seed);
      const { presentation } = activity.toPresentation!(q, "en");
      shown.add(JSON.stringify(presentation));
      const fr = activity.toPresentation!(q, "fr").presentation;
      expect(JSON.stringify(fr)).not.toContain("undefined");
    }
    expect(shown.size).toBeGreaterThan(1);
  });
});
