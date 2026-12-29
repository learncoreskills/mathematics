import { runConformance } from "@learncoreskills/activity-kit";
import { describe, expect, it } from "vitest";

import activity from "./index";

describe("preschool-how-many-altogether", () => {
  it("passes conformance", () => {
    expect(runConformance(activity, { folderName: "preschool-how-many-altogether" }).failures).toEqual([]);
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

  it("asks for the total of the two groups, within each tier's range, in both kinds of story", () => {
    type Payload = { story: "add" | "put"; groups: { n: number; cells: number[]; lid: boolean }[] };
    const ranges = [
      [2, 5],
      [6, 10],
      [6, 10],
    ] as const;
    for (const tier of [1, 2, 3]) {
      const [lo, hi] = ranges[tier - 1]!;
      const stories = new Set<string>();
      const totals = new Set<number>();
      for (let seed = 1; seed <= 200; seed++) {
        const q = activity.generateQuestion(tier, seed);
        const { story, groups } = q["payload"] as Payload;
        const [a, b] = [groups[0]!, groups[1]!];
        const total = a.n + b.n;
        expect(q.correctId).toBe(String(total));
        expect(total).toBeGreaterThanOrEqual(lo);
        expect(total).toBeLessThanOrEqual(hi);
        expect(Math.min(a.n, b.n)).toBeGreaterThanOrEqual(1);
        expect(b.lid).toBe(false);
        expect(a.lid).toBe(tier === 3);
        // Every group that shows has exactly as many shells as it counts for.
        for (const g of groups) expect(g.cells).toHaveLength(g.lid ? 0 : g.n);
        stories.add(story);
        totals.add(total);
      }
      expect([...stories].sort()).toEqual(["add", "put"]);
      expect(totals.size).toBe(hi - lo + 1);
    }
  });

  it("starts each tier with two different totals and both kinds of story", () => {
    const story = (tier: number, seed: number) => (activity.generateQuestion(tier, seed)["payload"] as { story: string }).story;
    for (const tier of [1, 2, 3]) {
      expect(activity.generateQuestion(tier, 1).correctId).not.toBe(activity.generateQuestion(tier, 2).correctId);
      expect(story(tier, 1)).not.toBe(story(tier, 2));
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
