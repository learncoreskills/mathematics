import { runConformance } from "@learncoreskills/activity-kit";
import { describe, expect, it } from "vitest";

import activity from "./index";

describe("preschool-doubles", () => {
  it("passes conformance", () => {
    expect(runConformance(activity, { folderName: "preschool-doubles" }).failures).toEqual([]);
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

  it("totals exactly the doubles up to 5 + 5, harder by tier", () => {
    type Card = { a: number; b: number; left: string; right: string };
    for (const tier of activity.manifest.tiers as number[]) {
      const doubles = new Set<number>();
      const counts = new Set<number>();
      for (let seed = 1; seed <= 300; seed++) {
        const q = activity.generateQuestion(tier, seed);
        const { cards } = q["payload"] as { cards: Card[] };
        expect(cards.length).toBe(tier === 1 ? 3 : 4);
        expect(new Set(cards.map((c) => `${c.a}+${c.b}`)).size).toBe(cards.length);
        for (const c of cards) {
          expect(Math.max(c.a, c.b)).toBeLessThanOrEqual(5);
          expect(Math.min(c.a, c.b)).toBeGreaterThanOrEqual(1);
          if (tier === 1) expect([c.left, c.right]).toEqual(["both", "both"]);
          if (tier === 2) expect([c.left, c.right].sort()).toEqual(["dots", "num"]);
          if (tier === 3) expect([c.left, c.right]).toEqual(["num", "num"]);
        }
        const same = cards.filter((c) => c.a === c.b);
        // Some cars are doubles and some are not, and how many changes.
        expect(same.length).toBeGreaterThan(0);
        expect(same.length).toBeLessThan(cards.length);
        counts.add(same.length);
        same.forEach((c) => doubles.add(c.a));
        // Tier 3: one other car has the total of a double, or of another double up to 5 + 5.
        if (tier === 3) expect(cards.some((c) => c.a !== c.b && Math.abs(c.a - c.b) === 2)).toBe(true);
        expect(q.correctId).toBe(cards.map((c) => (c.a === c.b ? c.a + c.b : 0)).join(","));
        expect(activity.validateAnswer(q, q.correctId!).correct).toBe(true);
        expect(activity.validateAnswer(q, cards.map((c) => c.a + c.b).join(",")).correct).toBe(false);
        expect(activity.validateAnswer(q, cards.map(() => 0).join(",")).correct).toBe(false);
      }
      expect(counts.size).toBeGreaterThan(1);
      expect(Math.max(...doubles)).toBe(tier === 1 ? 3 : 5);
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
