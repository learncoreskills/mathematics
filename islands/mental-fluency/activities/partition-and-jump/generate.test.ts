import { runConformance } from "@learncoreskills/activity-kit";
import { describe, expect, it } from "vitest";

import { judgeLeap } from "../../../../shared/world-games/leaps";
import activity from "./index";

interface Payload {
  a: number;
  b: number;
  sub: boolean;
  exact: boolean;
}

describe("partition-and-jump", () => {
  it("passes conformance", () => {
    expect(runConformance(activity, { folderName: "partition-and-jump" }).failures).toEqual([]);
  });

  it("adds and takes away two-digit numbers, harder at each tier, with every landing on two digits", () => {
    for (const tier of [1, 2, 3]) {
      const kinds = new Set<boolean>();
      for (let seed = 1; seed <= 300; seed++) {
        const q = activity.generateQuestion(tier, seed);
        const { a, b, sub, exact } = q["payload"] as Payload;
        expect(exact).toBe(tier < 3);
        kinds.add(sub);
        const sign = sub ? -1 : 1;
        const result = a + sign * b;
        for (const n of [a, b, result]) {
          expect(n).toBeGreaterThanOrEqual(10);
          expect(n).toBeLessThanOrEqual(99);
        }
        expect(b % 10).toBeGreaterThan(0);
        const crosses = sub ? b % 10 > a % 10 : (a % 10) + (b % 10) > 10;
        // Adding crosses a ten from tier 2; taking away needs an exchange only at tier 3.
        expect(crosses).toBe(sub ? tier === 3 : tier > 1);
        expect(a).toBeLessThanOrEqual(89);
        if (tier === 1) expect(b).toBeLessThanOrEqual(24);
        if (tier === 3) expect(b % 10).toBeGreaterThanOrEqual(7);

        // Tens and ones is always right; one ten too far then back only counts at tier 3.
        const tens = Math.floor(b / 10) * 10;
        for (const big of [tens, tens + 10]) {
          const small = b - big;
          const mid = a + sign * big;
          expect(mid).toBeGreaterThanOrEqual(10);
          expect(mid).toBeLessThanOrEqual(99);
          const verdict = judgeLeap({ a, b, sub, exact }, { big: sign * big, small: sign * small, mid, end: result });
          expect(verdict).toBe(exact && big !== tens ? "notsplit" : "right");
        }
        expect(activity.validateAnswer(q, "right").correct).toBe(true);
        expect(activity.validateAnswer(q, "land").correct).toBe(false);
      }
      expect(kinds.size).toBe(2);
    }
  });

  it("adds on the first seed and takes away on the second, in every tier", () => {
    for (const tier of [1, 2, 3]) {
      expect([1, 2].map((seed) => (activity.generateQuestion(tier, seed)["payload"] as Payload).sub)).toEqual([false, true]);
    }
  });

  it("names the slip", () => {
    const sum = { a: 34, b: 29, sub: false, exact: false };
    const right = { big: 20, small: 9, mid: 54, end: 63 };
    expect(judgeLeap(sum, right)).toBe("right");
    expect(judgeLeap(sum, { big: 30, small: -1, mid: 64, end: 63 })).toBe("right");
    expect(judgeLeap(sum, { ...right, big: -20, small: -9 })).toBe("direction");
    expect(judgeLeap(sum, { ...right, big: 90, small: 2 })).toBe("swapped");
    expect(judgeLeap(sum, { ...right, big: 30, small: 1 })).toBe("further");
    expect(judgeLeap(sum, { ...right, small: 8 })).toBe("hops");
    expect(judgeLeap(sum, { ...right, mid: 53 })).toBe("mid");
    expect(judgeLeap(sum, { big: 30, small: -1, mid: 64, end: 65 })).toBe("turned");
    expect(judgeLeap(sum, { ...right, end: 53 })).toBe("ten");
    expect(judgeLeap(sum, { ...right, end: 62 })).toBe("land");
    expect(judgeLeap({ ...sum, exact: true }, { big: 30, small: -1, mid: 64, end: 63 })).toBe("notsplit");
    expect(judgeLeap({ a: 38, b: 19, sub: false, exact: false }, { big: 20, small: -1, mid: 58, end: 57 })).toBe("right");
    expect(judgeLeap({ a: 52, b: 27, sub: true, exact: true },{ big: -20, small: -7, mid: 32, end: 35 })).toBe("ten");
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
