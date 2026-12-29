import { runConformance } from "@learncoreskills/activity-kit";
import { describe, expect, it } from "vitest";

import activity from "./index";

describe("preschool-all-together", () => {
  it("passes conformance", () => {
    expect(runConformance(activity, { folderName: "preschool-all-together" }).failures).toEqual([]);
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

  it("asks for the sum of two separate groups, in every round", () => {
    const ranges: Record<number, [number, number]> = { 1: [2, 5], 2: [6, 8], 3: [7, 10] };
    const stages: Record<number, string> = { 1: "bunches", 2: "heap", 3: "hold" };
    for (const tier of [1, 2, 3]) {
      const totals = new Set<number>();
      for (let seed = 1; seed <= 300; seed++) {
        const q = activity.generateQuestion(tier, seed);
        const p = q["payload"] as { islands: number[]; stage: string };
        const total = p.islands[0]! + p.islands[1]!;
        expect(p.islands).toHaveLength(2);
        expect(Math.min(...p.islands)).toBeGreaterThanOrEqual(1);
        expect(q.correctId).toBe(String(total));
        expect(p.stage).toBe(stages[tier]);
        totals.add(total);
      }
      const [lo, hi] = ranges[tier]!;
      expect([...totals].sort((x, y) => x - y)).toEqual(Array.from({ length: hi - lo + 1 }, (_, i) => lo + i));
      // The first two seeds, shown as samples, have different answers.
      const [first, second] = [1, 2].map((seed) => activity.generateQuestion(tier, seed));
      expect(first!.correctId).not.toBe(second!.correctId);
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
