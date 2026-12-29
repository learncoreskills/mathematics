import { runConformance } from "@learncoreskills/activity-kit";
import { describe, expect, it } from "vitest";

import activity from "./index";

describe("preschool-ten-frame", () => {
  it("passes conformance", () => {
    expect(runConformance(activity, { folderName: "preschool-ten-frame" }).failures).toEqual([]);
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

  it("asks for the lit and dark parts of the ten windows actually shown", () => {
    for (const tier of [1, 2, 3, 4, 5]) {
      const counts = new Set<number>();
      const frames = new Set<string>();
      for (let seed = 1; seed <= 200; seed++) {
        const q = activity.generateQuestion(tier, seed);
        const { lit, asks } = q["payload"] as { lit: number[]; asks: string[] };
        const n = lit.length;
        counts.add(n);
        expect(new Set(lit).size).toBe(n);
        expect(lit.every((i) => i >= 0 && i < 10)).toBe(true);
        expect(q.correctId).toBe(`L${String(asks[0] === "more" ? n - 5 : n)}D${String(10 - n)}`);
        expect(q.optionIds).toContain(q.correctId);
        const top = lit.filter((i) => i < 5).length;
        if (tier === 1) expect(top).toBe(5);
        if (tier === 2) expect(top).toBe(Math.min(n, 5));
        if (tier === 3) expect(n - top).toBe(5);
        if (tier === 4) {
          // At most one window stands without its partner above or below.
          const single = lit.filter((i) => !lit.includes((i + 5) % 10));
          expect(single.length).toBe(n % 2);
        }
        if (tier === 5) {
          for (const floor of [top, n - top]) {
            expect(floor).toBeGreaterThan(0);
            expect(floor).toBeLessThan(5);
          }
          expect(lit.some((i) => i % 5 <= 2 && lit.includes(i + 1) && lit.includes(i + 2))).toBe(false);
          expect(lit.filter((i) => !lit.includes((i + 5) % 10)).length).toBeGreaterThanOrEqual(2);
        }
        frames.add([...lit].sort((a, b) => a - b).join(""));
      }
      if (tier === 1) expect(frames.size).toBe(8);
      const expected = [[6, 7, 8, 9], [3, 4, 5, 6, 7, 8, 9], [6, 7, 8, 9], [4, 5, 6, 7, 8, 9], [4, 5, 6, 7]][tier - 1]!;
      expect([...counts].sort((a, b) => a - b)).toEqual(expected);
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
