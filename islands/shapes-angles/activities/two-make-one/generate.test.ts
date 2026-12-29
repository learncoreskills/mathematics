import { runConformance } from "@learncoreskills/activity-kit";
import { describe, expect, it } from "vitest";

import { docks, spin, type JoinShape, type Point } from "../../../../shared/world-games/slidejoin";
import activity from "./index";

describe("two-make-one", () => {
  it("really builds the shape it asks for, at every tier", () => {
    for (const tier of [1, 2, 3] as const) {
      const seen = new Set<string>();
      for (let seed = 1; seed <= 200; seed++) {
        const q = activity.generateQuestion(tier, seed);
        const { scene } = activity.toPresentation!(q, "en").presentation as unknown as {
          scene: { a: Point[]; b: Point[]; slide?: Point };
        };
        const want = q.correctId as JoinShape;
        seen.add(want);
        if (scene.slide) {
          const [x, y] = scene.slide;
          const dock = docks(scene.a, scene.b).find((d) => Math.abs(d.x - x) < 1e-6 && Math.abs(d.y - y) < 1e-6);
          expect(dock?.shape).toBe(want);
        } else {
          const reachable = [0, 1, 2, 3].flatMap((t) => docks(scene.a, spin(scene.b, 2 * t)).map((d) => d.shape));
          expect(reachable).toContain(want);
          // Choosing the turn and the side matters: some other way makes a different shape or none fits.
          const perTurn = [0, 1, 2, 3].map((t) => docks(scene.a, spin(scene.b, 2 * t)));
          expect(perTurn.some((ways) => ways.length === 0 || ways.some((d) => d.shape !== want))).toBe(true);
        }
      }
      // Every name the tier teaches is sometimes the answer.
      const expected = {
        1: ["circle", "hexagon", "rectangle", "square"],
        2: ["hexagon", "rectangle", "square", "triangle"],
        3: ["hexagon", "rectangle", "square", "triangle"],
      }[tier];
      expect([...seen].sort()).toEqual(expected);
    }
  });

  it("passes conformance", () => {
    expect(runConformance(activity, { folderName: "two-make-one" }).failures).toEqual([]);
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
