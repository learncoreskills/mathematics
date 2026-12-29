import { runConformance } from "@learncoreskills/activity-kit";
import { describe, expect, it } from "vitest";

import activity from "./index";

describe("two-plates-halves", () => {
  it("passes conformance", () => {
    expect(runConformance(activity, { folderName: "two-plates-halves" }).failures).toEqual([]);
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

  it("has exactly one fair pair, and both equality and the total must be checked", () => {
    const ranges: Record<number, [number, number]> = { 1: [4, 10], 2: [8, 14], 3: [12, 20] };
    for (const tier of activity.manifest.tiers as number[]) {
      const places = new Set<number>();
      const halves = new Set<number>();
      for (let seed = 1; seed <= 300; seed++) {
        const q = activity.generateQuestion(tier, seed);
        const { total, pairs } = q["payload"] as { total: number; pairs: [number, number][] };
        const [lo, hi] = ranges[tier]!;
        expect(total % 2).toBe(0);
        expect(total).toBeGreaterThanOrEqual(lo);
        expect(total).toBeLessThanOrEqual(hi);
        const half = total / 2;
        const fair = pairs.filter(([a, b]) => a === b && a + b === total);
        expect(fair).toEqual([[half, half]]);
        expect(pairs.some(([a, b]) => a === b && a + b !== total)).toBe(true);
        expect(pairs.some(([a, b]) => a !== b && a + b === total)).toBe(true);
        expect(pairs.every(([a, b]) => a >= 1 && b >= 1)).toBe(true);
        expect(new Set(pairs.map((p) => [...p].sort((x, y) => x - y).join("/"))).size).toBe(pairs.length);
        expect(pairs).toHaveLength(tier >= 3 ? 4 : 3);
        expect(q.correctId).toBe(`${half}:${half}:${half}`);
        places.add(pairs.findIndex(([a, b]) => a === half && b === half));
        halves.add(half);
      }
      expect(places.size).toBe(tier >= 3 ? 4 : 3);
      expect(halves.size).toBeGreaterThanOrEqual(4);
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
