import { runConformance } from "@learncoreskills/activity-kit";
import { describe, expect, it } from "vitest";

import { climbTiers, judgeClimb } from "../../../../shared/world-games/towerclimb";
import activity from "./index";

describe("subtract-through-ten", () => {
  it("passes conformance", () => {
    expect(runConformance(activity, { folderName: "subtract-through-ten" }).failures).toEqual([]);
  });

  it("subtracts within 20 through ten by adding up, and names each slip", () => {
    for (const tier of [1, 2, 3]) {
      const gaps = new Set<number>();
      for (let seed = 1; seed <= 200; seed++) {
        const q = activity.generateQuestion(tier, seed);
        const { low, high } = q["payload"] as { low: number; high: number };
        expect(low).toBeGreaterThanOrEqual(3);
        expect(low).toBeLessThan(10);
        expect(high).toBeGreaterThan(10);
        expect(high).toBeLessThanOrEqual(18);
        const right = { first: 10 - low, second: high - 10, total: high - low };
        expect(right.first + right.second).toBe(right.total);
        expect(right.first).toBeLessThanOrEqual(9);
        expect(right.second).toBeLessThanOrEqual(9);
        gaps.add(right.total);
        expect(judgeClimb(low, high, right)).toBe("right");
        expect(judgeClimb(low, high, { ...right, first: right.first + 1 })).toBe("ten");
        expect(judgeClimb(low, high, { ...right, second: right.second + 1 })).toBe("top");
        expect(judgeClimb(low, high, { ...right, total: right.total + 1 })).toBe("sum");
        expect(activity.validateAnswer(q, "right").correct).toBe(true);
        for (const slip of ["ten", "top", "sum"]) expect(activity.validateAnswer(q, slip).correct).toBe(false);
      }
      expect(gaps.size).toBeGreaterThan(4);
    }
  });

  it("takes support away as the tiers rise", () => {
    expect([1, 2, 3].map((t) => [climbTiers(t).floors, climbTiers(t).rungs])).toEqual([
      [true, true],
      [true, false],
      [false, false],
    ]);
  });

  it("speaks English and French with no missing words", () => {
    for (const tier of [1, 2, 3]) {
      for (const lang of ["en", "fr"] as const) {
        const shown = JSON.stringify(activity.toPresentation!(activity.generateQuestion(tier, 3), lang).presentation);
        expect(shown).not.toMatch(/undefined|§/);
      }
    }
  });
});
