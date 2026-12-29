import { runConformance } from "@learncoreskills/activity-kit";
import { describe, expect, it } from "vitest";

import {
  BOARD,
  HALF,
  RULER_START,
  judgeBridges,
  solveBridges,
  strokeOn,
  type Point,
  type Ruler,
} from "../../../../shared/world-games/rulerbridge.js";
import activity from "./index";

type Scene = { posts: (Point & { icon: string })[]; pairs: [number, number][] };

const sceneOf = (tier: number, seed: number) => {
  const q = activity.generateQuestion(tier, seed);
  return { q, scene: (activity.toPresentation!(q, "en").presentation as unknown as { scene: Scene }).scene };
};

const slope = (scene: Scene): number => {
  const [a, b] = solveBridges(scene.posts, scene.pairs);
  return Math.abs((b ?? a)!.ruler.a);
};

describe("connect-the-dots-ruler", () => {
  it("passes conformance", () => {
    expect(runConformance(activity, { folderName: "connect-the-dots-ruler" }).failures).toEqual([]);
  });

  it("can always be drawn with the ruler, and only that is accepted", () => {
    for (const tier of [1, 2, 3]) {
      for (let seed = 1; seed <= 60; seed++) {
        const { q, scene } = sceneOf(tier, seed);
        const moves = solveBridges(scene.posts, scene.pairs);
        for (const m of moves) {
          expect(Math.abs(m.from)).toBeLessThanOrEqual(HALF);
          expect(Math.abs(m.to)).toBeLessThanOrEqual(HALF);
          expect(m.ruler.x >= 0 && m.ruler.x <= BOARD.w && m.ruler.y >= 0 && m.ruler.y <= BOARD.h).toBe(true);
        }
        const strokes = moves.map((m) => strokeOn(m.ruler, m.from, m.to));
        expect(judgeBridges(strokes, scene.posts, scene.pairs), `${tier}/${seed}`).toBe("right");
        // Drawing without moving the ruler never works.
        expect(judgeBridges([strokeOn(RULER_START, -100, 100)], scene.posts, scene.pairs)).not.toBe("right");
        expect(activity.validateAnswer(q, "right").correct).toBe(true);
        for (const slip of ["crooked", "short", "long"]) expect(activity.validateAnswer(q, slip).correct).toBe(false);
      }
    }
  });

  it("gets harder by tier and varies the lines", () => {
    for (const tier of [1, 2, 3]) {
      const angles = new Set<number>();
      const firstAsked = new Set<number>();
      for (let seed = 1; seed <= 60; seed++) {
        const { scene } = sceneOf(tier, seed);
        expect(scene.posts.length).toBe([2, 4, 3][tier - 1]);
        expect(scene.pairs.length).toBe(tier === 3 ? 2 : 1);
        expect(new Set(scene.posts.map((p) => p.icon)).size).toBe(scene.posts.length);
        if (tier === 1) expect(slope(scene)).toBeLessThanOrEqual(30);
        if (tier === 2) expect(slope(scene)).toBeGreaterThanOrEqual(45);
        angles.add(solveBridges(scene.posts, scene.pairs)[0]!.ruler.a);
        firstAsked.add(scene.pairs[0]![0]);
      }
      expect(angles.size).toBeGreaterThan(3);
      expect(firstAsked.size).toBeGreaterThan(1);
    }
  });

  it("names the slip", () => {
    const posts = [
      { x: 100, y: 100 },
      { x: 300, y: 100 },
      { x: 300, y: 220 },
    ];
    const one: [number, number][] = [[0, 1]];
    const flat: Ruler = { x: 200, y: 100, a: 0 };
    expect(judgeBridges([strokeOn(flat, -100, 100)], posts, one)).toBe("right");
    expect(judgeBridges([strokeOn(flat, 100, -100)], posts, one)).toBe("right");
    expect(judgeBridges([strokeOn(flat, -100, 60)], posts, one)).toBe("short");
    expect(judgeBridges([strokeOn(flat, -130, 100)], posts, one)).toBe("long");
    expect(judgeBridges([strokeOn({ ...flat, y: 120 }, -100, 100)], posts, one)).toBe("crooked");
    expect(judgeBridges([strokeOn({ ...flat, a: 15 }, -100, 100)], posts, one)).toBe("crooked");
    expect(judgeBridges([strokeOn({ x: 300, y: 160, a: 90 }, -60, 60)], posts, one)).toBe("wrongpost");
    const two: [number, number][] = [
      [0, 1],
      [1, 2],
    ];
    expect(judgeBridges([strokeOn(flat, -100, 100)], posts, two)).toBe("missing");
  });
});
