import { runConformance } from "@learncoreskills/activity-kit";
import { describe, expect, it } from "vitest";

import activity from "./index";

type Payload = { mode: string; total: number; take: number; gone: number[]; max: number };

const RANGES = [
  [3, 5],
  [4, 8],
  [6, 10],
] as const;

describe("preschool-how-many-left", () => {
  it("passes conformance", () => {
    expect(runConformance(activity, { folderName: "preschool-how-many-left" }).failures).toEqual([]);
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

  it("asks what is left after taking away, within each tier's range", () => {
    for (const tier of [1, 2, 3]) {
      const [lo, hi] = RANGES[tier - 1]!;
      const totals = new Set<number>();
      let none = 0;
      for (let seed = 1; seed <= 400; seed++) {
        const q = activity.generateQuestion(tier, seed);
        const { mode, total, take, gone, max } = q["payload"] as Payload;
        const left = total - take;
        expect(mode).toBe(["send", "watch", "hidden"][tier - 1]);
        expect(q.correctId).toBe(String(left));
        expect(total).toBeGreaterThanOrEqual(lo);
        expect(total).toBeLessThanOrEqual(hi);
        expect(take).toBeGreaterThanOrEqual(1);
        expect(left).toBeGreaterThanOrEqual(tier === 1 ? 1 : 0);
        expect(left).toBeLessThanOrEqual(max);
        // Counting the swimmers never gives the answer.
        expect(take).not.toBe(left);
        expect(new Set(gone).size).toBe(take);
        for (const spot of gone) expect(spot).toBeLessThan(total);
        totals.add(total);
        if (left === 0) none++;
      }
      expect(totals.size).toBe(hi - lo + 1);
      if (tier > 1) expect(none).toBeGreaterThan(0);
      expect(none).toBeLessThan(100);
    }
  });

  it("starts each tier with two different answers", () => {
    for (const tier of [1, 2, 3]) {
      expect(activity.generateQuestion(tier, 1).correctId).not.toBe(activity.generateQuestion(tier, 2).correctId);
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
