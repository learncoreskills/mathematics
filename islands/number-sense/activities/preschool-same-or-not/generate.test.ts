import { runConformance } from "@learncoreskills/activity-kit";
import { describe, expect, it } from "vitest";

import activity from "./index";

describe("preschool-same-or-not", () => {
  it("passes conformance", () => {
    expect(runConformance(activity, { folderName: "preschool-same-or-not" }).failures).toEqual([]);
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

  it("asks for the other plate's count, starting with more, fewer and the same", () => {
    type Payload = { mine: { start: number; order: number[] }; theirs: { cells: number[] } };
    for (const [tier, max] of [[1, 5], [2, 7], [3, 10]] as const) {
      const starts = new Set<string>();
      const targets = new Set<number>();
      for (let seed = 1; seed <= 200; seed++) {
        const q = activity.generateQuestion(tier, seed);
        const { mine, theirs } = q["payload"] as Payload;
        const target = theirs.cells.length;
        expect(q.correctId).toBe(String(target));
        expect(new Set(theirs.cells).size).toBe(target);
        expect([...mine.order].sort((a, b) => a - b)).toEqual(Array.from({ length: 15 }, (_, i) => i));
        expect(Math.min(mine.start, target)).toBeGreaterThanOrEqual(1);
        expect(Math.max(mine.start, target)).toBeLessThanOrEqual(max);
        starts.add(mine.start === target ? "same" : mine.start > target ? "more" : "fewer");
        targets.add(target);
      }
      expect([...starts].sort()).toEqual(["fewer", "more", "same"]);
      expect(targets.size).toBeGreaterThanOrEqual(5);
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
