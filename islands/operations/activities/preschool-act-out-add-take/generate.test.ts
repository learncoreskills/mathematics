import { runConformance } from "@learncoreskills/activity-kit";
import { describe, expect, it } from "vitest";

import activity from "./index";

describe("preschool-act-out-add-take", () => {
  it("passes conformance", () => {
    expect(runConformance(activity, { folderName: "preschool-act-out-add-take" }).failures).toEqual([]);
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

  it("asks for the story's animals and their sum, from a sea that holds more", () => {
    const ranges: Record<number, [number, number]> = { 1: [4, 5], 2: [6, 8], 3: [7, 10] };
    for (const tier of [1, 2, 3]) {
      const stories = new Set<boolean>();
      const starts = new Set<number>();
      const spare = new Set<number>();
      for (let seed = 1; seed <= 300; seed++) {
        const q = activity.generateQuestion(tier, seed);
        const p = q["payload"] as {
          start: number;
          need: Record<string, number>;
          sea: string[];
          hidden: boolean;
        };
        const total = p.start + Object.values(p.need).reduce((sum, n) => sum + n, 0);
        stories.add(p.start > 0);
        if (p.start > 0) {
          starts.add(p.start);
          spare.add(p.sea.filter((s) => s === "duck").length - p.need["duck"]!);
        }
        // Counting the sea, one kind or all of it, never gives the answer.
        expect(p.sea.length).not.toBe(total);
        for (const kind of Object.keys(p.need))
          expect(p.sea.filter((s) => s === kind).length).not.toBe(total);
        expect(q.correctId).toBe(`ok-${String(total)}`);
        expect(total).toBeGreaterThanOrEqual(ranges[tier]![0]);
        expect(total).toBeLessThanOrEqual(ranges[tier]![1]);
        for (const [kind, n] of Object.entries(p.need))
          expect(p.sea.filter((s) => s === kind).length).toBeGreaterThan(n);
        expect(p.sea.some((s) => p.need[s] === undefined)).toBe(tier > 1);
        expect(p.hidden).toBe(tier === 3);
      }
      // Both kinds of story: more of the same come, and two kinds put together.
      expect(stories.size).toBe(2);
      expect([...starts].sort()).toEqual(tier === 1 ? [1, 2, 3] : [1, 2, 3, 4, 5]);
      expect(spare.size).toBeGreaterThanOrEqual(4);
      // The first two seeds: ducks already there with more swimming in, then two groups on an empty beach.
      const [add, put] = [1, 2].map((seed) => activity.generateQuestion(tier, seed));
      expect((add!["payload"] as { start: number }).start).toBeGreaterThan(0);
      expect((put!["payload"] as { start: number }).start).toBe(0);
      expect(add!.correctId).not.toBe(put!.correctId);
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
