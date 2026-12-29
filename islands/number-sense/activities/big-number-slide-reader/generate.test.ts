import { runConformance } from "@learncoreskills/activity-kit";
import { describe, expect, it } from "vitest";

import activity from "./index";

describe("big-number-slide-reader", () => {
  it("passes conformance", () => {
    expect(runConformance(activity, { folderName: "big-number-slide-reader" }).failures).toEqual([]);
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

  // F-2026-12-16-0300: G2-NS-8 is numbers to 10,000, so the parade must go past 1000.
  it("orders varied numbers past 1000 and never past 10,000 at every tier", () => {
    for (const tier of activity.manifest.tiers as number[]) {
      const rolled = new Set<number>();
      for (let seed = 1; seed <= 60; seed++) {
        const q = activity.generateQuestion(tier, seed);
        const sorted = q.correctId!.split(",").map(Number);
        expect(sorted, `tier ${tier} seed ${seed}`).toEqual([...sorted].sort((a, b) => a - b));
        expect(new Set(sorted).size).toBe(sorted.length);
        for (const v of sorted) rolled.add(v);
      }
      expect(Math.max(...rolled), `tier ${tier}`).toBeGreaterThan(1000);
      expect(Math.max(...rolled), `tier ${tier}`).toBeLessThanOrEqual(10000);
      // Not the same few numbers bunched under the ceiling.
      expect(rolled.size, `tier ${tier}`).toBeGreaterThan(100);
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
