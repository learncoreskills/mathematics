import { runConformance } from "@learncoreskills/activity-kit";
import { describe, expect, it } from "vitest";

import activity from "./index";

interface Scene {
  riders: { want: number }[];
  seats: number[];
  dots: boolean;
}

const roll = (tier: number, seed: number, lang: "en" | "fr" = "en") => {
  const q = activity.generateQuestion(tier, seed);
  const shown = activity.toPresentation!(q, lang);
  const scene = (shown.presentation as unknown as { scene: Scene }).scene;
  const starts = scene.riders.map((_, k) => scene.seats.filter((kind) => kind === k).length);
  return { q, shown, scene, wants: scene.riders.map((r) => r.want), starts };
};

describe("preschool-take-n", () => {
  it("passes conformance", () => {
    expect(runConformance(activity, { folderName: "preschool-take-n" }).failures).toEqual([]);
  });

  it("accepts exactly the numbers on the sign, never the untouched boat, one away, or that many taken off", () => {
    for (const tier of [1, 2, 3]) {
      for (let seed = 1; seed <= 150; seed++) {
        const { q, wants, starts } = roll(tier, seed);
        const ok = (counts: number[]) => activity.validateAnswer(q, counts.join(",")).correct;
        expect(ok(wants)).toBe(true);
        expect(ok(starts)).toBe(false);
        expect(ok(starts.map((n, k) => n - wants[k]!))).toBe(false);
        for (const [i] of wants.entries()) {
          expect(starts[i]).toBeGreaterThan(wants[i]!);
          for (const off of [-1, 1]) expect(ok(wants.map((n, k) => (k === i ? n + off : n)))).toBe(false);
        }
      }
    }
  });

  it("grows harder by tier, and no single number to take off dominates", () => {
    const ranges = [
      { tier: 1, kinds: 1, lo: 1, hi: 4, dots: true },
      { tier: 2, kinds: 1, lo: 5, hi: 9, dots: false },
      { tier: 3, kinds: 2, lo: 2, hi: 5, dots: false },
    ];
    for (const r of ranges) {
      const seen = new Set<number>();
      const taken = new Map<number, number>();
      for (let seed = 1; seed <= 300; seed++) {
        const { scene, wants, starts } = roll(r.tier, seed);
        expect([wants.length, scene.dots]).toEqual([r.kinds, r.dots]);
        for (const [i, want] of wants.entries()) {
          expect(want).toBeGreaterThanOrEqual(r.lo);
          expect(want).toBeLessThanOrEqual(r.hi);
          seen.add(want);
          const off = starts[i]! - want;
          taken.set(off, (taken.get(off) ?? 0) + 1);
        }
        if (r.kinds === 2) expect(wants[0]).not.toBe(wants[1]);
      }
      expect(seen.size).toBe(r.hi - r.lo + 1);
      expect(Math.max(...taken.values())).toBeLessThan(300 * r.kinds * 0.5);
    }
  });

  it("fills every prompt and hint in English and French", () => {
    for (const tier of [1, 2, 3]) {
      for (let seed = 1; seed <= 40; seed++) {
        for (const lang of ["en", "fr"] as const) {
          const text = JSON.stringify(roll(tier, seed, lang).shown.presentation);
          expect(text).not.toMatch(/undefined|§|\{(n|a|b)\}/);
        }
      }
    }
  });
});
