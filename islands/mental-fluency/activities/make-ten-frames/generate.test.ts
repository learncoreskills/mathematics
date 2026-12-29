import { runConformance } from "@learncoreskills/activity-kit";
import { describe, expect, it } from "vitest";

import { judgeTank, tankPairs, type TankPair } from "../../../../shared/world-games/tankframes";
import activity from "./index";

interface Payload {
  a: number;
  b: number;
  mode: string;
  holes: number[];
}

const roll = (tier: number, seed: number) => activity.generateQuestion(tier, seed);

describe("make-ten-frames", () => {
  it("passes conformance", () => {
    expect(runConformance(activity, { folderName: "make-ten-frames" }).failures).toEqual([]);
  });

  it("asks only sums that cross ten, with as many empty places as tank A needs", () => {
    for (const [tier, mode] of [[1, "move"], [2, "mark"], [3, "pump"]] as const) {
      const gaps = new Set<number>();
      const sums = new Set<string>();
      for (let seed = 1; seed <= 200; seed++) {
        const q = roll(tier, seed);
        const p = q["payload"] as Payload;
        expect(p.mode).toBe(mode);
        expect(p.a).toBeLessThanOrEqual(9);
        expect(p.b).toBeLessThanOrEqual(9);
        expect(p.a + p.b).toBeGreaterThan(10);
        expect(new Set(p.holes).size).toBe(10 - p.a);
        for (const h of p.holes) expect(h >= 0 && h <= 9).toBe(true);
        expect(activity.validateAnswer(q, "right").correct).toBe(true);
        for (const slip of ["short", "over", "whole", "rest", "total"]) expect(activity.validateAnswer(q, slip).correct).toBe(false);
        gaps.add(10 - p.a);
        sums.add(`${p.a}+${p.b}`);
      }
      expect(gaps.size).toBeGreaterThan(1);
      expect(sums.size).toBe(tankPairs(tier).length);
    }
  });

  it("never reuses a sum across tiers", () => {
    const all = [1, 2, 3].flatMap((tier) => tankPairs(tier).map(String));
    expect(new Set(all).size).toBe(all.length);
  });

  it("accepts only the split that fills the ten", () => {
    for (const tier of [1, 2, 3]) {
      for (const pair of tankPairs(tier)) {
        const [a, b]: TankPair = pair;
        const gap = 10 - a;
        const rest = b - gap;
        expect(rest).toBeGreaterThan(0);
        expect(judgeTank(pair, gap, rest, a + b)).toBe("right");
        expect(judgeTank(pair, gap - 1, rest, a + b)).toBe("short");
        expect(judgeTank(pair, gap + 1, rest, a + b)).toBe("over");
        expect(judgeTank(pair, gap, b, a + b)).toBe("whole");
        expect(judgeTank(pair, gap, rest - 1, a + b)).toBe("rest");
        expect(judgeTank(pair, gap, rest, a + b + 1)).toBe("total");
      }
    }
  });

  it("speaks English and French", () => {
    for (const tier of [1, 2, 3]) {
      for (const lang of ["en", "fr"] as const) {
        expect(JSON.stringify(activity.toPresentation!(roll(tier, 7), lang).presentation)).not.toMatch(/undefined|§/);
      }
    }
  });
});
