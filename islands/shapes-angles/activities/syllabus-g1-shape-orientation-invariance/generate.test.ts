import { runConformance } from "@learncoreskills/activity-kit";
import { describe, expect, it } from "vitest";

import { FIT_PERIOD, FIT_POINTS, FIT_SCALES, fitId, type FitPatch, type FitShape } from "../../../../shared/world-games/turnfit";

import activity from "./index";

/** The corners a patch covers on the sail, as an order-free text. */
const cover = (p: FitPatch): string =>
  FIT_POINTS[p.shape]
    .map(([x, y]) => {
      const a = (p.turn * Math.PI) / 4;
      const k = FIT_SCALES[p.size]! * 100;
      // The small offset keeps halves from rounding differently after a turn that changes nothing.
      return `${Math.round((x * Math.cos(a) - y * Math.sin(a)) * k + 0.01)},${Math.round((x * Math.sin(a) + y * Math.cos(a)) * k + 0.01)}`;
    })
    .sort()
    .join(" ");

const roll = (tier: number, seed: number) => {
  const q = activity.generateQuestion(tier, seed);
  const { hole, pieces } = q["payload"] as { hole: FitPatch; pieces: FitPatch[] };
  return { q, hole, pieces };
};

describe("syllabus-g1-shape-orientation-invariance", () => {
  it("passes conformance", () => {
    expect(runConformance(activity, { folderName: "syllabus-g1-shape-orientation-invariance" }).failures).toEqual([]);
  });

  it("has exactly one patch, turn and size that cover the hole", () => {
    for (const tier of [1, 2, 3]) {
      for (let seed = 1; seed <= 60; seed++) {
        const { q, hole, pieces } = roll(tier, seed);
        const fits = new Set<string>();
        for (const p of pieces) {
          for (let turn = 0; turn < 8; turn++) {
            for (let size = 0; size < FIT_SCALES.length; size++) {
              const tried = { shape: p.shape, turn, size };
              if (cover(tried) === cover(hole)) fits.add(fitId(tried));
            }
          }
        }
        expect([...fits]).toEqual([q.correctId]);
      }
    }
  });

  it("always needs both a turn and a new size", () => {
    for (const tier of [1, 2, 3]) {
      for (let seed = 1; seed <= 60; seed++) {
        const { hole, pieces } = roll(tier, seed);
        expect(pieces).toHaveLength(tier + 1);
        const same = pieces.find((p) => p.shape === hole.shape)!;
        const period = FIT_PERIOD[hole.shape];
        expect(same.turn % period).not.toBe(hole.turn % period);
        for (const p of pieces) expect(p.size).not.toBe(hole.size);
        if (tier === 1) for (const p of pieces) expect(p.turn).toBe(0);
      }
    }
  });

  it("varies the hole shape, and offers the triangle as a wrong patch too", () => {
    const rounds = (tier: number) => Array.from({ length: 120 }, (_, i) => roll(tier, i + 1));
    const all: FitShape[] = ["corner", "rectangle", "rhombus", "square", "trapezoid", "triangle"];
    for (const tier of [1, 2, 3]) {
      const seen = rounds(tier);
      const holes = [...new Set(seen.map((r) => r.hole.shape))].sort();
      expect(holes).toEqual(tier === 1 ? ["rectangle", "square", "triangle"] : all);
      // The triangle is sometimes the right patch and sometimes a wrong one.
      expect(seen.some((r) => r.hole.shape === "triangle")).toBe(true);
      expect(seen.some((r) => r.hole.shape !== "triangle" && r.pieces.some((p) => p.shape === "triangle"))).toBe(true);
    }
  });

  it("speaks French", () => {
    const fr = activity.toPresentation!(activity.generateQuestion(3, 4), "fr").presentation;
    expect(JSON.stringify(fr)).toContain("Répare la voile");
    expect(JSON.stringify(fr)).not.toContain("§");
  });
});
