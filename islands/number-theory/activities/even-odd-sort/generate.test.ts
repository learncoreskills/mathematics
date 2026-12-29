import { runConformance } from "@learncoreskills/activity-kit";
import { describe, expect, it } from "vitest";

import activity from "./index";

describe("even-odd-sort", () => {
  it("passes conformance", () => {
    expect(runConformance(activity, { folderName: "even-odd-sort" }).failures).toEqual([]);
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

  it("puts every number behind the right door, with both doors used and every number to 10 asked", () => {
    const ranges: Record<number, [number, number, number]> = { 1: [4, 1, 6], 2: [5, 5, 10], 3: [6, 1, 10] };
    for (const tier of [1, 2, 3]) {
      const [count, lo, hi] = ranges[tier]!;
      const asked = new Set<number>();
      const splits = new Set<number>();
      for (let seed = 1; seed <= 200; seed++) {
        const q = activity.generateQuestion(tier, seed);
        const parts = q.correctId!.split(",").map((p) => p.split("="));
        const numbers = parts.map(([n]) => Number(n));
        expect(new Set(numbers).size).toBe(count);
        for (const [n, door] of parts) {
          expect(Number(n)).toBeGreaterThanOrEqual(lo);
          expect(Number(n)).toBeLessThanOrEqual(hi);
          // Pair the gems off two by two: what is left decides the door.
          let left = Number(n);
          while (left >= 2) left -= 2;
          expect(door).toBe(left === 0 ? "even" : "odd");
          asked.add(Number(n));
        }
        const evens = parts.filter(([, d]) => d === "even").length;
        expect(evens).toBeGreaterThan(0);
        expect(evens).toBeLessThan(count);
        splits.add(evens);
        const tags = q["misconception"] as Record<string, string>;
        expect(tags[q.correctId!]).toBeUndefined();
        expect((q["optionIds"] as string[]).filter((id) => id !== q.correctId).every((id) => tags[id] !== undefined)).toBe(true);
      }
      expect(asked.size).toBe(hi - lo + 1);
      expect(splits.size).toBeGreaterThan(1);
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
