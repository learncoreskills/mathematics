import { runConformance } from "@learncoreskills/activity-kit";
import { describe, expect, it } from "vitest";

import activity from "./index";

describe("preschool-compare-groups", () => {
  it("passes conformance", () => {
    expect(runConformance(activity, { folderName: "preschool-compare-groups" }).failures).toEqual([]);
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

  it("answers from the two group sizes, with more, fewer and same all coming up", () => {
    type Group = { spots: { col: number; row: number }[] };
    for (const tier of [1, 2, 3]) {
      const answers = new Set<string>();
      const asks = new Set<string>();
      for (let seed = 1; seed <= 200; seed++) {
        const q = activity.generateQuestion(tier, seed);
        const { ask, a, b } = q["payload"] as { ask: "more" | "fewer"; a: Group; b: Group };
        const [na, nb] = [a.spots.length, b.spots.length];
        const expected = na === nb ? "same" : na > nb === (ask === "more") ? "a" : "b";
        expect(q.correctId).toBe(expected);
        for (const g of [a, b]) expect(new Set(g.spots.map((s) => `${String(s.col)}:${String(s.row)}`)).size).toBe(g.spots.length);
        expect(Math.max(na, nb)).toBeLessThanOrEqual(tier === 1 ? 5 : tier === 2 ? 7 : 10);
        answers.add(expected);
        asks.add(ask);
      }
      expect([...answers].sort()).toEqual(["a", "b", "same"]);
      expect(asks.size).toBe(tier === 1 ? 1 : 2);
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
