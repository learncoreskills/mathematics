import { runConformance } from "@learncoreskills/activity-kit";
import { describe, expect, it } from "vitest";

import activity from "./index";

describe("mirror-halves", () => {
  it("passes conformance", () => {
    expect(runConformance(activity, { folderName: "mirror-halves" }).failures).toEqual([]);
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

  it("varies the total, never repeating it from one seed to the next", () => {
    const expected: Record<number, number[]> = { 1: [4, 6, 8, 10], 2: [10, 12, 14], 3: [14, 16, 18, 20] };
    for (const tier of activity.manifest.tiers as number[]) {
      const totals = Array.from({ length: 60 }, (_, seed) => (activity.generateQuestion(tier, seed + 1)["vars"] as { n: number }).n);
      totals.slice(1).forEach((n, i) => expect(n).not.toBe(totals[i]));
      expect([...new Set(totals)].sort((a, b) => a - b)).toEqual(expected[tier]);
    }
  });

  it("has one fair share, at the true half of an even number to 20", () => {
    const ranges: Record<number, [number, number]> = { 1: [4, 10], 2: [10, 14], 3: [14, 20] };
    for (const tier of activity.manifest.tiers as number[]) {
      const halves = new Set<number>();
      for (let seed = 1; seed <= 200; seed++) {
        const q = activity.generateQuestion(tier, seed);
        const { cols } = q["payload"] as { cols: number[] };
        const total = cols.reduce((a, b) => a + b, 0);
        const [lo, hi] = ranges[tier]!;
        expect(total % 2).toBe(0);
        expect(total).toBeGreaterThanOrEqual(lo);
        expect(total).toBeLessThanOrEqual(hi);
        expect(q.correctId).toBe(`${total / 2}:${total / 2}`);
        const sums = cols.map((_, i) => cols.slice(0, i + 1).reduce((a, b) => a + b, 0));
        const folds = sums.filter((s) => 2 * s === total);
        expect(folds).toHaveLength(1);
        // The two sides never have as many columns, so the middle of the flag is no clue.
        expect(2 * (sums.indexOf(total / 2) + 1)).not.toBe(cols.length);
        halves.add(total / 2);
      }
      expect(halves.size).toBeGreaterThanOrEqual(3);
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
