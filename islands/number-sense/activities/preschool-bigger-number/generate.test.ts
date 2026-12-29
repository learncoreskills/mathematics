import { runConformance } from "@learncoreskills/activity-kit";
import { describe, expect, it } from "vitest";

import { judgeFish } from "../../../../shared/world-games/beatfish.js";
import activity from "./index";

type Scene = { rivals: number[]; fish: number[]; path: boolean };

const roll = (tier: number, seed: number, lang: "en" | "fr" = "en") => {
  const q = activity.generateQuestion(tier, seed);
  const shown = activity.toPresentation!(q, lang);
  return { q, shown, scene: shown.presentation.scene as unknown as Scene };
};

describe("preschool-bigger-number", () => {
  it("passes conformance", () => {
    expect(runConformance(activity, { folderName: "preschool-bigger-number" }).failures).toEqual([]);
  });

  it("asks for every numeral bigger than the number(s) to beat, so that only comparing works", () => {
    for (const tier of [1, 2, 3] as const) {
      const targets = new Set<number>();
      const counts = new Set<number>();
      for (let seed = 1; seed <= 300; seed++) {
        const { q, scene } = roll(tier, seed);
        const { rivals, fish } = scene;
        const top = Math.max(...rivals);
        const bigger = fish.filter((n) => n > top);
        expect(rivals).toHaveLength(tier === 3 ? 2 : 1);
        expect(scene.path).toBe(tier === 1);
        expect(fish).toHaveLength(tier === 1 ? 5 : 6);
        expect(new Set(fish).size).toBe(fish.length);
        for (const n of [...fish, ...rivals]) {
          expect(n).toBeGreaterThanOrEqual(0);
          expect(n).toBeLessThanOrEqual(10);
        }
        expect(bigger.length).toBeGreaterThanOrEqual(2);
        expect(fish.length - bigger.length).toBeGreaterThanOrEqual(2);
        if (tier === 1) for (const n of fish) expect(Math.abs(n - top)).toBeGreaterThanOrEqual(2);
        if (tier === 2) for (const n of [top - 1, top, top + 1]) expect(fish).toContain(n);
        if (tier === 3) {
          const low = Math.min(...rivals);
          expect(fish).toContain(top);
          expect(fish.some((n) => n > low && n < top)).toBe(true);
          expect(fish.some((n) => n <= low)).toBe(true);
        }
        expect(judgeFish(rivals, fish, bigger)).toBe("right");
        expect(judgeFish(rivals, fish, fish)).not.toBe("right");
        expect(judgeFish(rivals, fish, [])).toBe("missed");
        expect(activity.validateAnswer(q, "right").correct).toBe(true);
        expect(activity.validateAnswer(q, "missed").correct).toBe(false);
        targets.add(top);
        counts.add(bigger.length);
      }
      expect(targets.size).toBeGreaterThanOrEqual(5);
      expect(counts.size).toBeGreaterThan(1);
    }
  });

  it("names each kind of slip", () => {
    const fish = [2, 4, 6, 8, 9];
    expect(judgeFish([6], fish, [8, 9])).toBe("right");
    expect(judgeFish([6], fish, [4, 8, 9])).toBe("smaller");
    expect(judgeFish([6], fish, [6, 8, 9])).toBe("same");
    expect(judgeFish([6], fish, [8])).toBe("missed");
    expect(judgeFish([6, 3], fish, [4, 8, 9])).toBe("one");
    expect(judgeFish([6, 3], fish, [2, 8, 9])).toBe("smaller");
  });

  it("speaks English and French with no missing words", () => {
    for (const tier of [1, 2, 3]) {
      for (let seed = 1; seed <= 20; seed++) {
        const shown = JSON.stringify([roll(tier, seed, "en").shown.presentation, roll(tier, seed, "fr").shown.presentation]);
        expect(shown).not.toMatch(/undefined|NaN|§|q\.beatfish|"beatfish\./);
      }
    }
  });
});
