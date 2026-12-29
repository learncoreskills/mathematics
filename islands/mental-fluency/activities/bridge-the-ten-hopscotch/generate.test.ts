import { runConformance } from "@learncoreskills/activity-kit";
import { describe, expect, it } from "vitest";

import { judgeHopSplit, nextTen } from "../../../../shared/world-games/hopsplit";
import activity from "./index";

interface Payload {
  a: number;
  b: number;
  findTen: boolean;
  squares: boolean;
}

describe("bridge-the-ten-hopscotch", () => {
  it("passes conformance", () => {
    expect(runConformance(activity, { folderName: "bridge-the-ten-hopscotch" }).failures).toEqual([]);
  });

  it("always adds one digit to two digits across a ten, with a split that stops on that ten", () => {
    for (const tier of [1, 2, 3]) {
      const sums = new Set<string>();
      for (let seed = 1; seed <= 300; seed++) {
        const q = activity.generateQuestion(tier, seed);
        const { a, b, findTen, squares } = q["payload"] as Payload;
        sums.add(`${a}+${b}`);
        expect(a).toBeGreaterThanOrEqual(10);
        expect(a + b).toBeLessThanOrEqual(99);
        expect(b).toBeLessThanOrEqual(9);
        const gap = nextTen(a) - a;
        expect(gap).toBeGreaterThanOrEqual(1);
        // Past the ten, never just onto it: there is always a second hop.
        expect(b - gap).toBeGreaterThanOrEqual(1);
        if (tier === 1) expect(gap).toBeLessThanOrEqual(5);
        expect(squares).toBe(tier === 1);
        expect(findTen).toBe(tier === 3);
        const entry = { ten: nextTen(a), first: gap, second: b - gap, total: a + b };
        expect(judgeHopSplit({ a, b, findTen }, entry)).toBe("right");
        expect(activity.validateAnswer(q, "right").correct).toBe(true);
        expect(activity.validateAnswer(q, "first").correct).toBe(false);
      }
      expect(sums.size).toBeGreaterThan(40);
    }
  });

  it("names the slip", () => {
    const sum = { a: 47, b: 8, findTen: true };
    const right = { ten: 50, first: 3, second: 5, total: 55 };
    expect(judgeHopSplit(sum, right)).toBe("right");
    expect(judgeHopSplit(sum, { ...right, ten: 40 })).toBe("ten");
    expect(judgeHopSplit(sum, { ...right, first: 8, second: 0 })).toBe("whole");
    expect(judgeHopSplit(sum, { ...right, first: 4, second: 4 })).toBe("first");
    expect(judgeHopSplit(sum, { ...right, second: 8, total: 58 })).toBe("again");
    expect(judgeHopSplit(sum, { ...right, second: 4 })).toBe("split");
    expect(judgeHopSplit(sum, { ...right, total: 45 })).toBe("lostten");
    expect(judgeHopSplit(sum, { ...right, total: 54 })).toBe("land");
  });

  it("speaks English and French", () => {
    for (const tier of [1, 2, 3]) {
      for (let seed = 1; seed <= 20; seed++) {
        const q = activity.generateQuestion(tier, seed);
        for (const lang of ["en", "fr"] as const) {
          const shown = JSON.stringify(activity.toPresentation!(q, lang).presentation);
          expect(shown).not.toContain("undefined");
          expect(shown).not.toContain("§");
        }
      }
    }
  });
});
