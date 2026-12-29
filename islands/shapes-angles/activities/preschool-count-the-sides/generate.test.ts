import { runConformance } from "@learncoreskills/activity-kit";
import { describe, expect, it } from "vitest";

import { WALK_SHAPES, type Point } from "../../../../shared/world-games/walksides";
import activity from "./index";

/** How sharply the outline bends at corner `i`, in degrees (0 = straight on). */
function bend(points: Point[], i: number): number {
  const a = points[(i + points.length - 1) % points.length]!;
  const b = points[i]!;
  const c = points[(i + 1) % points.length]!;
  const turn = Math.atan2(c[1] - b[1], c[0] - b[0]) - Math.atan2(b[1] - a[1], b[0] - a[0]);
  return Math.abs(Math.atan2(Math.sin(turn), Math.cos(turn))) * (180 / Math.PI);
}

describe("preschool-count-the-sides", () => {
  it("draws every shape with exactly its number of clearly separate sides", () => {
    for (const shapes of Object.values(WALK_SHAPES)) {
      for (const [sides, outlines] of Object.entries(shapes)) {
        for (const points of outlines) {
          expect(points).toHaveLength(Number(sides));
          for (let i = 0; i < points.length; i++) {
            const next = points[(i + 1) % points.length]!;
            expect(Math.hypot(next[0] - points[i]![0], next[1] - points[i]![1])).toBeGreaterThan(20);
            // no corner so flat that two sides look like one
            expect(bend(points, i), `${sides} sides, corner ${i}`).toBeGreaterThan(25);
          }
        }
      }
    }
  });

  it("gives tier 2 clearly long and short sides, with three to six of them", () => {
    expect(Object.keys(WALK_SHAPES[2]!)).toEqual(["3", "4", "5", "6"]);
    for (const points of Object.values(WALK_SHAPES[2]!).flat()) {
      const lengths = points.map((p, i) => {
        const next = points[(i + 1) % points.length]!;
        return Math.hypot(next[0] - p[0], next[1] - p[1]);
      });
      expect(Math.max(...lengths) / Math.min(...lengths), JSON.stringify(points)).toBeGreaterThanOrEqual(2);
    }
  });

  it("asks for the number of sides of the shape on screen, and every choice is sometimes right", () => {
    for (const tier of [1, 2, 3]) {
      const answers = new Set<string>();
      const offered = new Set<string>();
      for (let seed = 1; seed <= 80; seed++) {
        const q = activity.generateQuestion(tier, seed);
        const { presentation, correctAnswer } = activity.toPresentation!(q, "en");
        const { scene } = presentation as unknown as { scene: { points: Point[]; choices: number[] } };
        expect(correctAnswer).toBe(String(scene.points.length));
        answers.add(String(correctAnswer));
        for (const c of scene.choices) offered.add(String(c));
      }
      expect([...answers].sort()).toEqual([...offered].sort());
    }
  });

  it("passes conformance", () => {
    expect(runConformance(activity, { folderName: "preschool-count-the-sides" }).failures).toEqual([]);
  });

  it("accepts its own correct answer and refuses a wrong one", () => {
    for (const tier of activity.manifest.tiers as number[]) {
      for (let seed = 1; seed <= 12; seed++) {
        const q = activity.generateQuestion(tier, seed);
        const { correctAnswer } = activity.toPresentation!(q, "en");
        expect(activity.validateAnswer(q, correctAnswer).correct).toBe(true);
        expect(activity.validateAnswer(q, "not-an-answer").correct).toBe(false);
      }
    }
  });

  it("speaks English and French and rolls new numbers for new seeds", () => {
    const shown = new Set<string>();
    for (let seed = 1; seed <= 30; seed++) {
      const q = activity.generateQuestion(1, seed);
      const { presentation } = activity.toPresentation!(q, "en");
      shown.add(JSON.stringify(presentation));
      const fr = activity.toPresentation!(q, "fr").presentation;
      expect(JSON.stringify(fr)).not.toContain("undefined");
    }
    expect(shown.size).toBeGreaterThan(1);
  });
});
