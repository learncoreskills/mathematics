import { runConformance } from "@learncoreskills/activity-kit";
import { describe, expect, it } from "vitest";

import { judgeFix, type FixTask } from "../../../../shared/world-games/fixpairs.js";
import activity from "./index";

const task = (tier: number, seed: number): FixTask => activity.generateQuestion(tier, seed)["payload"] as FixTask;
const SEEDS = Array.from({ length: 60 }, (_, i) => i + 1);

describe("preschool-pairs", () => {
  it("passes conformance", () => {
    expect(runConformance(activity, { folderName: "preschool-pairs" }).failures).toEqual([]);
  });

  it("asks odd and even groups, 3 to 10, growing with the tier", () => {
    for (const [tier, lo, hi] of [[1, 3, 6], [2, 5, 8], [3, 7, 10]] as const) {
      const sizes = SEEDS.map((seed) => task(tier, seed).n);
      expect(new Set(sizes.map((n) => n % 2))).toEqual(new Set([0, 1]));
      for (const n of sizes) expect(n >= lo && n <= hi).toBe(true);
    }
  });

  it("accepts either change in tier 1, and no change for an even group", () => {
    for (const seed of SEEDS) {
      const t = task(1, seed);
      const odd = t.n % 2 === 1;
      for (const total of odd ? [t.n - 1, t.n + 1] : [t.n]) {
        expect(judgeFix(t, { total, saidLeft: odd, saidPairs: total / 2 })).toBe("right");
        expect(judgeFix(t, { total, saidLeft: !odd, saidPairs: total / 2 })).not.toBe("right");
        expect(judgeFix(t, { total, saidLeft: odd, saidPairs: total })).toBe("counted-all");
      }
    }
  });

  it("allows exactly one final group in tiers 2 and 3, reachable by at most one change", () => {
    for (const tier of [2, 3]) {
      const changes = new Set<number>();
      for (const seed of SEEDS) {
        const t = task(tier, seed);
        const saidLeft = t.n % 2 === 1;
        const right = [t.n - 1, t.n, t.n + 1].filter((total) => judgeFix(t, { total, saidLeft, saidPairs: total / 2 }) === "right");
        expect(right).toEqual([t.want * 2]);
        changes.add(t.want * 2 - t.n);
      }
      expect(changes).toEqual(new Set([-1, 0, 1]));
    }
  });
});
