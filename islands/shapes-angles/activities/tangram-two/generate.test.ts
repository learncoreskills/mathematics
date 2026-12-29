import { runConformance } from "@learncoreskills/activity-kit";
import { describe, expect, it } from "vitest";

import { code } from "../../../../shared/world-games/jigfill.js";
import { glassCells, joinPair, judgeGlass, pairs, SHAPES, type GlassPiece } from "../../../../shared/world-games/seaglass.js";
import activity from "./index";

const roll = (tier: number, seed: number) => {
  const q = activity.generateQuestion(tier, seed);
  const p = q["payload"] as { shape: string; target: number[]; pieces: GlassPiece[]; canTurn: boolean };
  return { q, ...p };
};

describe("tangram-two", () => {
  it("passes conformance", () => {
    expect(runConformance(activity, { folderName: "tangram-two" }).failures).toEqual([]);
  });

  it("always offers a pair that fills the shape exactly, and a same-size pair that does not", () => {
    for (const tier of [1, 2, 3]) {
      for (let seed = 1; seed <= 100; seed++) {
        const { q, target, pieces, canTurn } = roll(tier, seed);
        const all = pairs(pieces.length).map(([i, j]) => ({ a: pieces[i]!, b: pieces[j]!, verdict: judgeGlass(target, pieces[i]!, pieces[j]!, canTurn) }));
        const good = all.filter((p) => p.verdict === "fits");
        expect(good.length).toBeGreaterThanOrEqual(1);
        expect(good.length).toBeLessThanOrEqual(2);
        expect(all.some((p) => p.verdict === "shape")).toBe(true);
        for (const { a, b } of good) {
          const spots = joinPair(target, a, b, canTurn)!;
          const cells = [a, b].flatMap((p, k) => glassCells(p.kind, spots[k]!.turn).map(([x, y, qu]) => code([x + spots[k]!.x, y + spots[k]!.y, qu])));
          expect(cells.sort((x, y) => x - y)).toEqual(target);
        }
        expect(canTurn).toBe(tier > 1);
        if (canTurn) expect(pairs(pieces.length).some(([i, j]) => joinPair(target, pieces[i]!, pieces[j]!, false))).toBe(false);
        expect(activity.validateAnswer(q, "fits").correct).toBe(true);
        for (const wrong of ["small", "big", "shape"]) expect(activity.validateAnswer(q, wrong).correct).toBe(false);
      }
    }
  });

  it("uses every shape of each tier, in English and French", () => {
    for (const tier of [1, 2, 3] as const) {
      const shapes = new Set<string>();
      for (let seed = 1; seed <= 100; seed++) {
        const { q, shape } = roll(tier, seed);
        shapes.add(shape);
        for (const lang of ["en", "fr"] as const) {
          expect(JSON.stringify(activity.toPresentation!(q, lang).presentation)).not.toMatch(/undefined|NaN|§/);
        }
      }
      expect(shapes.size).toBe(Object.keys(SHAPES[tier]).length);
    }
  });
});
