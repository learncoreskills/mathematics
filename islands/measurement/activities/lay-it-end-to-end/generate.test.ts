import { runConformance } from "@learncoreskills/activity-kit";
import { describe, expect, it } from "vitest";

import { CUBE_STEPS, judgePath, landing, type CubePathPuzzle } from "../../../../shared/world-games/cubepath.js";
import activity from "./index";

type Payload = CubePathPuzzle & { guides: number };

const SEEDS = Array.from({ length: 200 }, (_, i) => i + 1);

function read(tier: number, seed: number) {
  const q = activity.generateQuestion(tier, seed);
  return { q, p: q["payload"] as Payload };
}

const path = (p: Payload): number[] => Array.from({ length: p.len }, (_, i) => p.start + i * CUBE_STEPS);

describe("lay-it-end-to-end", () => {
  it("passes conformance", () => {
    expect(runConformance(activity, { folderName: "lay-it-end-to-end" }).failures).toEqual([]);
  });

  it("is right only for touching cubes from end to end with the matching tag", () => {
    for (const tier of [1, 2, 3]) {
      for (const seed of SEEDS) {
        const { q, p } = read(tier, seed);
        const good = path(p);
        expect(activity.validateAnswer(q, judgePath(good, p.start, p.len, p.len)).correct).toBe(true);
        expect(activity.validateAnswer(q, judgePath(good, p.start, p.len, p.len + 1)).correct).toBe(false);
        const last = good[good.length - 1]!;
        expect(judgePath([...good.slice(0, -1), last + 1], p.start, p.len, p.len)).toBe("gap");
        expect(judgePath([...good.slice(0, -1), last - 1], p.start, p.len, p.len)).toBe("overlap");
        expect(judgePath(good.slice(0, -1), p.start, p.len, p.len - 1)).toBe("short");
        expect(judgePath([...good, last + CUBE_STEPS], p.start, p.len, p.len + 1)).toBe("past");
        expect(judgePath(good.map((at) => at + 1), p.start, p.len, p.len)).toBe("start");
        expect(good[good.length - 1]! + CUBE_STEPS).toBeLessThanOrEqual(p.board);
      }
    }
  });

  it("never drops a cube already in its place", () => {
    for (const tier of [1, 2, 3]) {
      for (const seed of SEEDS) {
        const { p } = read(tier, seed);
        const good = path(p);
        for (let i = 0; i < p.len; i++) expect(landing(good.slice(0, i), p)).not.toBe(good[i]);
      }
    }
  });

  it("gets harder by tier", () => {
    for (const seed of SEEDS) {
      const one = read(1, seed).p;
      expect(one.start).toBe(0);
      expect(one.guides).toBe(2);
      expect(one.len).toBeGreaterThanOrEqual(3);
      expect(one.len).toBeLessThanOrEqual(5);
      const two = read(2, seed).p;
      expect(two.start).toBeGreaterThan(0);
      expect(two.guides).toBe(1);
      expect(two.len).toBeGreaterThanOrEqual(5);
      expect(two.len).toBeLessThanOrEqual(7);
      const three = read(3, seed).p;
      expect(three.guides).toBe(0);
      expect(three.len).toBeGreaterThanOrEqual(7);
      expect(three.len).toBeLessThanOrEqual(9);
    }
  });

  it("speaks English and French and varies the lengths", () => {
    for (const tier of [1, 2, 3]) {
      const lengths = new Set<string>();
      for (const seed of SEEDS) {
        const q = activity.generateQuestion(tier, seed);
        lengths.add(q.correctId!);
        for (const lang of ["en", "fr"] as const) {
          const text = JSON.stringify(activity.toPresentation!(q, lang).presentation);
          expect(text).not.toContain("undefined");
          expect(text).not.toContain("§");
        }
      }
      expect(lengths.size).toBeGreaterThanOrEqual(3);
    }
  });
});
