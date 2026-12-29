import { runConformance } from "@learncoreskills/activity-kit";
import { describe, expect, it } from "vitest";

import { judgeDance, type DanceTask } from "../../../../shared/world-games/dancepairs.js";
import activity from "./index";

const taskOf = (tier: number, seed: number) => activity.generateQuestion(tier, seed)["payload"] as DanceTask;

describe("pair-up-partners", () => {
  it("passes conformance", () => {
    expect(runConformance(activity, { folderName: "pair-up-partners" }).failures).toEqual([]);
  });

  it("accepts only the real pairs and leftover, for every seed", () => {
    for (let seed = 1; seed <= 60; seed++) {
      for (const tier of [1, 2]) {
        const task = taskOf(tier, seed);
        expect(task.n).toBeGreaterThanOrEqual(2);
        expect(task.n).toBeLessThanOrEqual(tier === 1 ? 6 : 10);
        const pairs = Math.floor(task.n / 2);
        const alone = task.n % 2;
        const reply = { pairs, alone, saidPairs: pairs, saidAlone: alone === 1 };
        expect(judgeDance(task, reply)).toBe("right");
        expect(judgeDance(task, { ...reply, saidAlone: alone === 0 })).toBe(alone === 1 ? "missed-alone" : "saw-alone");
        if (tier === 2) expect(judgeDance(task, { ...reply, saidPairs: task.n })).toBe("counted-dancers");
      }
      const task = taskOf(3, seed);
      const total = task.pairs * 2 + task.left;
      expect(total).toBeLessThanOrEqual(task.n);
      const reply = { pairs: task.pairs, alone: task.left, saidTotal: total };
      expect(judgeDance(task, reply)).toBe("right");
      expect(judgeDance(task, { ...reply, saidTotal: total + 1 })).toBe("build-total");
      expect(judgeDance(task, { ...reply, pairs: task.pairs - 1 })).toBe("build-pairs");
      expect(judgeDance(task, { ...reply, alone: 1 - task.left })).toBe("build-alone");
    }
  });

  it("varies the totals in each tier, about half with a dancer left over", () => {
    const expected = [[2, 3, 4, 5], [5, 6, 7, 8], [5, 6, 7, 8, 9, 10]];
    for (const [i, tier] of [1, 2, 3].entries()) {
      const total = (seed: number) => {
        const task = taskOf(tier, seed);
        return tier === 3 ? task.pairs * 2 + task.left : task.n;
      };
      const totals = Array.from({ length: 400 }, (_, s) => total(s + 1));
      expect([...new Set(totals)].sort((a, b) => a - b)).toEqual(expected[i]);
      const odd = totals.filter((t) => t % 2 === 1).length;
      expect(odd).toBeGreaterThan(160);
      expect(odd).toBeLessThan(240);
      // Replaying does not ask the same numbers again.
      expect(total(1)).not.toBe(total(2));
    }
  });

  it("rolls both leftover and no leftover in every tier, in English and French", () => {
    for (const tier of [1, 2, 3]) {
      const seen = new Set<number>();
      for (let seed = 1; seed <= 30; seed++) {
        const task = taskOf(tier, seed);
        seen.add(tier === 3 ? task.left : task.n % 2);
        const q = activity.generateQuestion(tier, seed);
        for (const lang of ["en", "fr"] as const) expect(JSON.stringify(activity.toPresentation!(q, lang).presentation)).not.toMatch(/undefined|NaN|§|\{pairs\}/);
      }
      expect([...seen].sort()).toEqual([0, 1]);
    }
  });
});
