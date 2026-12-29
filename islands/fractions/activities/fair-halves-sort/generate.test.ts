import { runConformance } from "@learncoreskills/activity-kit";
import { describe, expect, it } from "vitest";

import { PAIR_LEVELS, type PairOffPayload } from "../../../../shared/fractopia-games/pairOff.js";
import activity from "./index";

/** Deals the toys one each to two friends, like a child would: the half, or `x` when one is left. */
function deal(n: number): string {
  let each = 0;
  let left = n;
  while (left >= 2) {
    left -= 2;
    each++;
  }
  return left === 0 ? String(each) : "x";
}

describe("fair-halves-sort", () => {
  it("passes conformance", () => {
    expect(runConformance(activity, { folderName: "fair-halves-sort" }).failures).toEqual([]);
  });

  it("is right only when every basket is shared as two friends would", () => {
    for (const tier of [1, 2, 3] as const) {
      const { mode, low, high, max } = PAIR_LEVELS[tier];
      const fairCounts = new Set<number>();
      for (let seed = 1; seed <= 200; seed++) {
        const q = activity.generateQuestion(tier, seed);
        const payload = q["payload"] as PairOffPayload;
        expect(payload.mode).toBe(mode);
        const sizes = payload.baskets.map((b) => b.n);
        expect(new Set(sizes).size).toBe(3);
        for (const b of payload.baskets) {
          expect(b.n).toBeGreaterThanOrEqual(low);
          expect(b.n).toBeLessThanOrEqual(high);
          expect(b.n / 2).toBeLessThan(max);
          expect(new Set(b.spots).size).toBe(mode === "tick" ? b.n : 0);
        }
        const right = sizes.map(deal);
        const fair = right.filter((part) => part !== "x").length;
        expect([1, 2]).toContain(fair);
        fairCounts.add(fair);
        expect(activity.validateAnswer(q, right.join("-")).correct).toBe(true);
        for (const id of q["optionIds"] as string[]) expect(activity.validateAnswer(q, id).correct).toBe(id === right.join("-"));
      }
      expect(fairCounts.size).toBe(2);
    }
  });

  it("gives a reason for every one-basket slip and three hints, in both languages", () => {
    for (const tier of [1, 2, 3]) {
      for (let seed = 1; seed <= 20; seed++) {
        const q = activity.generateQuestion(tier, seed);
        const tags = q["misconception"] as Record<string, string>;
        expect(Object.keys(tags)).toHaveLength(q.optionIds!.length - 1);
        for (const lang of ["en", "fr"] as const) {
          const { presentation } = activity.toPresentation!(q, lang);
          expect(JSON.stringify(presentation)).not.toMatch(/undefined|NaN/);
          if (presentation.kind !== "choice") throw new Error("expected a choice question");
          const { ui } = presentation.scene as unknown as { ui: Record<string, string> };
          for (const tag of new Set(Object.values(tags))) expect(ui[`reason.${tag}`], `${lang} ${tag}`).toBeTruthy();
          for (const step of [1, 2, 3]) expect(ui[`hint.${step}`], `${lang} ${step}`).toBeTruthy();
        }
      }
    }
  });
});
