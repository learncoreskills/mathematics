import { runConformance } from "@learncoreskills/activity-kit";
import { describe, expect, it } from "vitest";

import activity from "./index";

type Payload = { count: number; lit: number[]; cover: boolean; numeral: boolean };

describe("mirror-doubles", () => {
  it("passes conformance", () => {
    expect(runConformance(activity, { folderName: "mirror-doubles" }).failures).toEqual([]);
  });

  it("asks for a matching twin and the double, up to 5 + 5, harder by tier", () => {
    const range: Record<number, [number, number]> = { 1: [1, 3], 2: [1, 5], 3: [1, 5] };
    for (const tier of activity.manifest.tiers as number[]) {
      const seen = new Set<number>();
      const times = [0, 0, 0, 0, 0, 0];
      for (let seed = 1; seed <= 200; seed++) {
        const q = activity.generateQuestion(tier, seed);
        const p = q["payload"] as Payload;
        seen.add(p.count);
        times[p.count]!++;
        // Tier 3 gives nothing to count on the first rocket.
        expect(p.lit.length).toBe(tier >= 3 ? 0 : p.count);
        expect(new Set(p.lit).size).toBe(p.lit.length);
        expect(p.cover).toBe(tier >= 2);
        expect(p.numeral).toBe(tier >= 3);
        expect(q.correctId).toBe(`${p.count}:${p.count + p.count}`);
        expect(activity.validateAnswer(q, q.correctId!).correct).toBe(true);
        // A twin that does not match, or one rocket alone, is refused.
        expect(activity.validateAnswer(q, `${p.count + 1}:${2 * p.count}`).correct).toBe(false);
        expect(activity.validateAnswer(q, `${p.count}:${p.count}`).correct).toBe(false);
      }
      const [lo, hi] = range[tier]!;
      expect([...seen].sort()).toEqual(Array.from({ length: hi - lo + 1 }, (_, i) => lo + i));
      if (tier >= 2) {
        // Mostly 3, 4 and 5, and no one total is common enough to be tapped without thinking.
        expect(times[3]! + times[4]! + times[5]!).toBeGreaterThan(120);
        expect(Math.max(...times)).toBeLessThan(80);
      }
    }
  });

  it("gives several different doubles within a short run on tiers 2 and 3", () => {
    for (const tier of [2, 3]) {
      const totals = Array.from({ length: 10 }, (_, i) => activity.generateQuestion(tier, i + 1).correctId);
      expect(new Set(totals).size).toBeGreaterThanOrEqual(3);
    }
  });

  it("speaks English and French with no unfilled words", () => {
    for (const tier of activity.manifest.tiers as number[]) {
      const q = activity.generateQuestion(tier, 3);
      for (const lang of ["en", "fr"] as const) {
        const text = JSON.stringify(activity.toPresentation!(q, lang).presentation);
        expect(text).not.toMatch(/undefined|NaN|§|\{n\}/);
      }
    }
  });
});
