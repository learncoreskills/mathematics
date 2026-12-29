import { runConformance } from "@learncoreskills/activity-kit";
import { describe, expect, it } from "vitest";

import activity from "./index";

interface Scene {
  cap: number;
  dots: boolean;
  lid: boolean;
  asks: { want: number }[];
}

const roll = (tier: number, seed: number, lang: "en" | "fr" = "en") => {
  const q = activity.generateQuestion(tier, seed);
  const shown = activity.toPresentation!(q, lang);
  const scene = (shown.presentation as unknown as { scene: Scene }).scene;
  return { q, shown, scene };
};

describe("preschool-give-n", () => {
  it("passes conformance", () => {
    expect(runConformance(activity, { folderName: "preschool-give-n" }).failures).toEqual([]);
  });

  it("accepts exactly the numbers asked, and nothing one away", () => {
    for (const tier of [1, 2, 3]) {
      for (let seed = 1; seed <= 100; seed++) {
        const { q, scene } = roll(tier, seed);
        const wants = scene.asks.map((a) => a.want);
        expect(activity.validateAnswer(q, wants.join(",")).correct).toBe(true);
        for (const [i] of wants.entries()) {
          for (const off of [-1, 1]) {
            expect(activity.validateAnswer(q, wants.map((n, k) => (k === i ? n + off : n)).join(",")).correct).toBe(false);
          }
        }
      }
    }
  });

  it("grows harder by tier, with a limit that does not hint at the number", () => {
    const ranges = [
      { tier: 1, kinds: 1, lo: 1, hi: 5, cap: 8, dots: true, lid: false },
      { tier: 2, kinds: 1, lo: 6, hi: 10, cap: 13, dots: false, lid: false },
      { tier: 3, kinds: 2, lo: 2, hi: 7, cap: 9, dots: false, lid: true },
    ];
    for (const r of ranges) {
      const seen = new Set<number>();
      for (let seed = 1; seed <= 200; seed++) {
        const { scene } = roll(r.tier, seed);
        expect([scene.asks.length, scene.cap, scene.dots, scene.lid]).toEqual([r.kinds, r.cap, r.dots, r.lid]);
        for (const { want } of scene.asks) {
          expect(want).toBeGreaterThanOrEqual(r.lo);
          expect(want).toBeLessThanOrEqual(r.hi);
          seen.add(want);
        }
        if (r.kinds === 2) expect(scene.asks[0]!.want).not.toBe(scene.asks[1]!.want);
      }
      expect(seen.size).toBe(r.hi - r.lo + 1);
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
