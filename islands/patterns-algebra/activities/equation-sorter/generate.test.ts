import { runConformance } from "@learncoreskills/activity-kit";
import { describe, expect, it } from "vitest";

import { isTrap, sideValue, truthOf, type TipScale } from "../../../../shared/world-games/tipcall";
import activity from "./index";

const SEEDS = 200;
const scalesOf = (q: ReturnType<typeof activity.generateQuestion>): TipScale[] => (q["payload"] as { scales: TipScale[] }).scales;

describe("equation-sorter", () => {
  it("passes conformance", () => {
    expect(runConformance(activity, { folderName: "equation-sorter" }).failures).toEqual([]);
  });

  it("is right exactly when each call matches the two totals", () => {
    for (const tier of [1, 2, 3]) {
      for (let seed = 1; seed <= SEEDS; seed++) {
        const q = activity.generateQuestion(tier, seed);
        const want = scalesOf(q).map((s) => {
          const gap = sideValue(s.left) - sideValue(s.right);
          return gap === 0 ? "level" : gap > 0 ? "left" : "right";
        });
        expect(activity.validateAnswer(q, want.join(",")).correct).toBe(true);
        expect(activity.validateAnswer(q, "level,level,level").correct).toBe(false);
        const levels = want.filter((c) => c === "level").length;
        expect(levels === 1 || levels === 2).toBe(true);
      }
    }
  });

  it("gets harder by tier and stays within 20", () => {
    for (const tier of [1, 2, 3]) {
      const answers = new Set<string>();
      for (let seed = 1; seed <= SEEDS; seed++) {
        const q = activity.generateQuestion(tier, seed);
        answers.add(q.correctId!);
        const scales = scalesOf(q);
        for (const s of scales) {
          for (const side of [s.left, s.right]) {
            expect(sideValue(side)).toBeGreaterThanOrEqual(1);
            expect(sideValue(side)).toBeLessThanOrEqual(tier === 1 ? 10 : tier === 2 ? 12 : 18);
            expect(Math.max(...side.map(Math.abs))).toBeLessThanOrEqual(20);
          }
          if (tier === 1) expect([s.left.length, s.right.length].sort()).toEqual([1, 2]);
          if (tier === 2) expect([s.left.length, s.right.length]).toEqual([2, 2]);
          if (tier > 1) expect(s.left.map(Math.abs).some((n) => s.right.map(Math.abs).includes(n))).toBe(false);
          if (tier === 3 && truthOf(s) !== "level") expect(Math.abs(sideValue(s.left) - sideValue(s.right))).toBeLessThanOrEqual(2);
        }
        if (tier === 1) {
          expect(scales.some((s) => s.left.length === 1)).toBe(true);
          expect(scales.some((s) => s.right.length === 1)).toBe(true);
        } else expect(scales.some(isTrap)).toBe(true);
        if (tier === 3) expect(scales.filter((s) => s.left.length === 3 || s.right.length === 3)).toHaveLength(1);
      }
      // 18 call patterns have one or two level scales; all of them turn up.
      expect(answers.size).toBe(18);
    }
  });

  it("speaks English and French", () => {
    for (let seed = 1; seed <= 20; seed++) {
      const q = activity.generateQuestion(2, seed);
      for (const lang of ["en", "fr"] as const) {
        const shown = JSON.stringify(activity.toPresentation!(q, lang).presentation);
        expect(shown).not.toMatch(/undefined|§/);
      }
    }
  });
});
