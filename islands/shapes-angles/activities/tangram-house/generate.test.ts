import { runConformance } from "@learncoreskills/activity-kit";
import { describe, expect, it } from "vitest";

import { cutFits, judgeSplit, pieceName, SPLIT_TIERS, splitDots, splitPieces, splitPlan, type Cut, type FigureId, type PieceName, type Point } from "../../../../shared/world-games/splitter";
import activity from "./index";

const solved = (id: FigureId, flip: boolean, blocks: boolean) => {
  const plan = splitPlan(id, flip);
  const names = splitPieces(plan.outline, plan.cuts).map((p) => pieceName(p, blocks));
  return { ...plan, names };
};

describe("tangram-house", () => {
  it("passes conformance", () => {
    expect(runConformance(activity, { folderName: "tangram-house" }).failures).toEqual([]);
  });

  it("can cut every figure, both ways round, into the asked number of named pieces", () => {
    SPLIT_TIERS.forEach((figures, level) => {
      const blocks = level === 2;
      for (const id of figures) {
        for (const flip of [false, true]) {
          const { outline, cuts, pieces, names } = solved(id, flip, blocks);
          const dots = splitDots(outline).map(String);
          for (const cut of cuts) {
            expect(cutFits(outline, cut), `${id} ${flip}`).toBe(true);
            for (const end of cut) expect(dots).toContain(String(end));
          }
          expect(pieces, id).toBe(level === 0 ? 2 : 3);
          expect(names, `${id} ${flip}`).toHaveLength(pieces);
          expect(names).not.toContain(undefined);
          expect(judgeSplit(outline, cuts, names, pieces, blocks)).toBe("right");
          // Nothing cut, a forgotten name and a wrong name are all refused.
          expect(judgeSplit(outline, [], [], pieces, blocks)).toBe("count");
          expect(judgeSplit(outline, cuts, [undefined, ...names.slice(1)], pieces, blocks)).toBe("name");
          const wrong: PieceName = blocks ? (names[0] === "cube" ? "cuboid" : "cube") : names[0] === "triangle" ? "square" : "triangle";
          expect(judgeSplit(outline, cuts, [wrong, ...names.slice(1)], pieces, blocks)).toBe("name");
        }
      }
    });
  });

  it("can be solved with the tappable dots alone, and accepts every such split", () => {
    const area = (poly: Point[]) => Math.abs(poly.reduce((sum, [x, y], i) => sum + x * poly[(i + 1) % poly.length]![1] - poly[(i + 1) % poly.length]![0] * y, 0)) / 2;
    SPLIT_TIERS.forEach((figures, level) => {
      const blocks = level === 2;
      for (const id of figures) {
        for (const flip of [false, true]) {
          const { outline, pieces } = splitPlan(id, flip);
          const dots = splitDots(outline);
          const cuts: Cut[] = dots.flatMap((a, i) => dots.slice(i + 1).map((b): Cut => [a, b])).filter((c) => cutFits(outline, c));
          // Each cut goes edge to edge, so it adds a piece or more: two cuts reach every split into two or three.
          const tries: Cut[][] = cuts.flatMap((a, i) => [[a], ...cuts.slice(i + 1).map((b) => [a, b])]);
          let found = 0;
          for (const made of tries) {
            const parts = splitPieces(outline, made);
            const names = parts.map((p) => pieceName(p, blocks));
            if (parts.length !== pieces || names.includes(undefined)) continue;
            found++;
            // No part of the figure is lost, and the split is accepted.
            expect(parts.reduce((sum, p) => sum + area(p), 0)).toBeCloseTo(area(outline), 5);
            expect(judgeSplit(outline, made, names, pieces, blocks)).toBe("right");
          }
          expect(found, `${id} ${flip}`).toBeGreaterThan(0);
        }
      }
    });
  }, 120_000);

  it("offers dots inside long edges, so the garage and the tee can be cut", () => {
    const has = (id: FigureId, points: Point[]) => {
      const dots = splitDots(splitPlan(id, false).outline).map(String);
      for (const p of points) expect(dots, id).toContain(String(p));
    };
    has("garage", [[2, 0], [4, 1]]);
    has("tee", [[1, 1], [2, 1], [1, 3], [2, 3]]);
  });

  it("asks for squares, rectangles and triangles in 2D, and cubes and cuboids in the block models", () => {
    const named = (level: number) => new Set(SPLIT_TIERS[level]!.flatMap((id) => solved(id, false, level === 2).names));
    expect(named(0)).toEqual(new Set(["square", "rectangle", "triangle"]));
    expect(named(1)).toEqual(new Set(["square", "rectangle", "triangle"]));
    expect(named(2)).toEqual(new Set(["cube", "cuboid"]));
  });

  it("refuses a slanted cut that leaves an odd piece, and cuts along or outside the figure", () => {
    const { outline } = splitPlan("house", false);
    expect(judgeSplit(outline, [[[0, 2], [2, 0]]], ["triangle", "triangle"], 2, false)).toBe("shape");
    expect(cutFits(outline, [[0, 0], [2, 0]])).toBe(false);
    expect(cutFits(splitPlan("step", false).outline, [[4, 1], [0, 3]])).toBe(false);
  });

  it("accepts another good way of cutting the same figure", () => {
    const { outline } = splitPlan("step", false);
    expect(judgeSplit(outline, [[[0, 1], [2, 1]]], ["square", "rectangle"], 2, false)).toBe("right");
  });

  it("has many figures per tier, houses first among them, and opens with different ones", () => {
    expect(SPLIT_TIERS[0]).toEqual(expect.arrayContaining(["house", "barn", "tallHouse", "flatHouse"]));
    for (const tier of [1, 2, 3]) {
      const figureOf = (seed: number) => (activity.toPresentation!(activity.generateQuestion(tier, seed), "en").presentation.scene as unknown as { figure: FigureId }).figure;
      expect(figureOf(1)).not.toBe(figureOf(2));
      const seen = new Set(Array.from({ length: 200 }, (_, i) => figureOf(i + 1)));
      expect(seen.size).toBe(SPLIT_TIERS[tier - 1]!.length);
      expect(seen.size).toBeGreaterThanOrEqual(7);
    }
  });

  it("serves the figures of its tier, in English and French", () => {
    for (const tier of [1, 2, 3]) {
      const shown = new Set<string>();
      for (let seed = 1; seed <= 40; seed++) {
        const q = activity.generateQuestion(tier, seed);
        const { presentation, correctAnswer } = activity.toPresentation!(q, "en");
        const scene = presentation.scene as unknown as { figure: FigureId; blocks: boolean; outline: Point[]; dots: Point[] };
        expect(scene.dots).toEqual(splitDots(scene.outline));
        expect(SPLIT_TIERS[tier - 1]).toContain(scene.figure);
        expect(scene.blocks).toBe(tier === 3);
        expect(activity.validateAnswer(q, correctAnswer).correct).toBe(true);
        expect(activity.validateAnswer(q, "shape").correct).toBe(false);
        expect(JSON.stringify(activity.toPresentation!(q, "fr").presentation)).not.toMatch(/undefined|§/);
        shown.add(scene.figure);
      }
      expect(shown.size).toBeGreaterThan(2);
    }
  });
});
