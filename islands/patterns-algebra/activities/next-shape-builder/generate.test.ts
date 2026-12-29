import { runConformance } from "@learncoreskills/activity-kit";
import { describe, expect, it } from "vitest";

import { judgeOrder, tilesOf, type OrderPattern, type OrderRound } from "../../../../shared/world-games/tileorder";
import activity from "./index";

interface Payload extends OrderRound {
  pattern: OrderPattern;
  figures: { n: number; tiles: [number, number][] }[];
  mark: boolean;
  max: number;
}

const roll = (tier: number, seed: number) => {
  const q = activity.generateQuestion(tier, seed);
  return { q, p: q["payload"] as Payload, n: Number((q["vars"] as { n: number }).n) };
};

describe("next-shape-builder", () => {
  it("passes conformance", () => {
    expect(runConformance(activity, { folderName: "next-shape-builder" }).failures).toEqual([]);
  });

  it("orders a later shape whose tile count and growth follow from the drawn shapes", () => {
    for (const tier of [1, 2, 3]) {
      for (let seed = 1; seed <= 300; seed++) {
        const { q, p, n } = roll(tier, seed);
        expect(p.figures.map((f) => f.n)).toEqual(tier === 3 ? [1, 3] : [1, 2, 3]);
        const first = p.figures[0]!.tiles.length;
        const third = p.figures.at(-1)!.tiles.length;
        const add = (third - first) / 2;
        expect(add).toBe(p.add);
        expect(p.target).toBe(first + add * (n - 1));
        expect(p.target).toBeLessThanOrEqual(20);
        expect(p.target).not.toBe(n);
        expect(n).toBeGreaterThanOrEqual(5);
        for (const f of p.figures) {
          expect(new Set(f.tiles.map(String)).size).toBe(f.tiles.length);
          expect(f.tiles.every(([x, y]) => x >= 0 && y >= 0)).toBe(true);
        }
        expect(judgeOrder(p, p.target, p.add)).toBe("right");
        expect(activity.validateAnswer(q, "right").correct).toBe(true);
        expect(activity.validateAnswer(q, "few").correct).toBe(false);
      }
    }
  });

  it("gets harder by tier and covers every growth and pattern", () => {
    const expected = { 1: [1, 2], 2: [2, 3], 3: [1, 2, 3] } as const;
    for (const tier of [1, 2, 3] as const) {
      const adds = new Set<number>();
      const patterns = new Set<string>();
      const items = new Set<string>();
      for (let seed = 1; seed <= 300; seed++) {
        const { p } = roll(tier, seed);
        adds.add(p.add);
        patterns.add(p.pattern);
        items.add(JSON.stringify([p.pattern, p.figures, p.step]));
        expect(p.mark).toBe(tier === 1);
        expect(p.gap).toBe(tier === 3);
        if (tier === 1) expect(p.step).toBe(5);
      }
      expect([...adds].sort()).toEqual(expected[tier]);
      expect(patterns.size).toBe(tier === 3 ? 6 : 4);
      expect(items.size).toBeGreaterThanOrEqual(10);
    }
  });

  it("keeps the old tiles when a shape grows", () => {
    for (const pattern of ["path", "tower", "road", "corner", "tee", "wall"] as const) {
      for (let k = 1; k < 6; k++) {
        const bigger = new Set(tilesOf(pattern, k + 1, 0).map(String));
        expect(tilesOf(pattern, k, 0).every((t) => bigger.has(String(t)))).toBe(true);
      }
    }
  });

  it("names the typical slips", () => {
    const round: OrderRound = { add: 2, target: 13, step: 6, third: 7, fourth: 9, gap: true };
    expect(judgeOrder(round, 13, 3)).toBe("rule");
    expect(judgeOrder(round, 13, 4)).toBe("jump");
    expect(judgeOrder(round, 19, 4)).toBe("jump");
    expect(judgeOrder(round, 9, 2)).toBe("next");
    expect(judgeOrder(round, 7, 2)).toBe("last");
    expect(judgeOrder(round, 11, 2)).toBe("short");
    expect(judgeOrder(round, 15, 2)).toBe("long");
    expect(judgeOrder(round, 12, 2)).toBe("few");
    expect(judgeOrder(round, 16, 2)).toBe("many");
  });

  it("speaks English and French with a reason for every slip", () => {
    for (const lang of ["en", "fr"] as const) {
      for (const tier of [1, 2, 3]) {
        const { q } = roll(tier, 4);
        const { presentation } = activity.toPresentation!(q, lang);
        const text = JSON.stringify(presentation);
        expect(text).not.toContain("undefined");
        expect(text).not.toContain("§");
        for (const tag of Object.values(q["misconception"] as Record<string, string>)) {
          expect(activity.strings[lang][`reason.${tag}`]).toBeTruthy();
        }
      }
    }
  });
});
