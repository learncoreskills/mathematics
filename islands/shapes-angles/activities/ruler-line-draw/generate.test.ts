import { runConformance } from "@learncoreskills/activity-kit";
import { describe, expect, it } from "vitest";

import { MAX_PULL, PEARL_TOL, STEP, across, endPeg, gap, judgeString, middle, type StringPuzzle } from "../../../../shared/world-games/stringtight.js";
import activity from "./index";

const sceneOf = (tier: number, seed: number) => {
  const q = activity.generateQuestion(tier, seed);
  return { q, scene: (activity.toPresentation!(q, "en").presentation as unknown as { scene: StringPuzzle }).scene };
};

const slope = (scene: StringPuzzle): number => {
  const a = scene.pegs[scene.from]!;
  const b = scene.pegs[endPeg(scene)]!;
  return (Math.atan2(Math.abs(b.y - a.y), Math.abs(b.x - a.x)) * 180) / Math.PI;
};

describe("ruler-line-draw", () => {
  it("passes conformance", () => {
    expect(runConformance(activity, { folderName: "ruler-line-draw" }).failures).toEqual([]);
  });

  it("accepts only a straight string on the right peg, always on the board", () => {
    for (const tier of [1, 2, 3]) {
      for (let seed = 1; seed <= 60; seed++) {
        const { q, scene } = sceneOf(tier, seed);
        const end = endPeg(scene);
        expect(end, `${tier}/${seed}`).toBeGreaterThanOrEqual(0);
        expect(judgeString(scene, end, 0)).toBe("right");
        expect(judgeString(scene, end, scene.slack)).toBe("loose");
        expect(Math.abs(scene.slack)).toBeGreaterThanOrEqual(4);
        for (let i = 0; i < scene.pegs.length; i++) {
          if (i === scene.from) continue;
          if (i !== end) expect(judgeString(scene, i, 0)).toBe(tier === 3 ? "missed" : "wrongpeg");
          const a = scene.pegs[scene.from]!;
          const b = scene.pegs[i]!;
          const m = middle(a, b);
          const n = across(a, b);
          for (const pull of [-MAX_PULL, MAX_PULL]) {
            const x = m.x + n.x * pull * STEP;
            const y = m.y + n.y * pull * STEP;
            expect(x >= 0 && x <= 400 && y >= 0 && y <= 300, `${tier}/${seed}`).toBe(true);
          }
        }
        expect(activity.validateAnswer(q, "right").correct).toBe(true);
        expect(activity.validateAnswer(q, "loose").correct).toBe(false);
      }
    }
  });

  it("gets harder by tier and varies the answer", () => {
    for (const tier of [1, 2, 3]) {
      const ends = new Set<number>();
      const sides = new Set<number>();
      for (let seed = 1; seed <= 60; seed++) {
        const { scene } = sceneOf(tier, seed);
        expect(scene.mode).toBe(["pull", "join", "pearl"][tier - 1]);
        expect(scene.pegs.length).toBe(tier === 1 ? 2 : 4);
        if (tier === 1) expect(slope(scene)).toBeLessThanOrEqual(21);
        if (tier === 2) expect(slope(scene)).toBeGreaterThanOrEqual(33);
        if (tier === 3) {
          const start = scene.pegs[scene.from]!;
          const touching = scene.pegs.filter((p, i) => i !== scene.from && gap(scene.pearl!, start, p) <= PEARL_TOL);
          expect(touching.length).toBe(1);
        }
        ends.add(endPeg(scene));
        sides.add(Math.sign(scene.slack));
      }
      expect(ends.size).toBeGreaterThan(1);
      expect(sides.size).toBe(2);
    }
  });
});
