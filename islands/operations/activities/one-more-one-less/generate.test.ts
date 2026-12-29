import { runConformance } from "@learncoreskills/activity-kit";
import { describe, expect, it } from "vitest";

import activity from "./index";

describe("one-more-one-less", () => {
  it("passes conformance", () => {
    expect(runConformance(activity, { folderName: "one-more-one-less" }).failures).toEqual([]);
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

  it("takes one barrel away per story step, within 10", () => {
    const starts: Record<number, Set<number>> = { 1: new Set(), 2: new Set(), 3: new Set() };
    for (const tier of [1, 2, 3]) {
      for (let seed = 1; seed <= 300; seed++) {
        const q = activity.generateQuestion(tier, seed);
        const n = (q["payload"] as { count: number }).count;
        starts[tier]!.add(n);
        const want = tier === 3 ? `${n - 1}:${n - 2}` : `1:${n - 1}`;
        expect(q.correctId).toBe(want);
        expect(q["optionIds"]).toContain(want);
        expect((q["misconception"] as Record<string, string>)[want]).toBeUndefined();
      }
    }
    expect([...starts[1]!].sort((a, b) => a - b)).toEqual([1, 2, 3, 4, 5]);
    expect([...starts[2]!].sort((a, b) => a - b)).toEqual([6, 7, 8, 9, 10]);
    expect([...starts[3]!].sort((a, b) => a - b)).toEqual([2, 3, 4, 5, 6, 7, 8, 9, 10]);
  });

  it("names the slip: nothing rolled, two rolled, or the start number said", () => {
    const q = activity.generateQuestion(2, 1);
    const n = (q["payload"] as { count: number }).count;
    const tags = q["misconception"] as Record<string, string>;
    expect(tags[`0:${n}`]).toBe("no-roll");
    expect(tags[`2:${n - 2}`]).toBe("extra-roll");
    expect(tags[`1:${n}`]).toBe("said-start");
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
