import { runConformance } from "@learncoreskills/activity-kit";
import { describe, expect, it } from "vitest";

import { anyFits, covered, solveFill, type FillPiece } from "../../../../shared/world-games/jigfill.js";
import activity from "./index";

const roll = (tier: number, seed: number) => {
  const q = activity.generateQuestion(tier, seed);
  const p = q["payload"] as { picture: string; target: number[]; pieces: FillPiece[]; canTurn: boolean };
  return { q, ...p };
};

describe("preschool-bigger-shape", () => {
  it("passes conformance", () => {
    expect(runConformance(activity, { folderName: "preschool-bigger-shape" }).failures).toEqual([]);
  });

  it("can always be filled exactly, with 3, 4 then 5 shapes", () => {
    for (const tier of [1, 2, 3]) {
      for (let seed = 1; seed <= 60; seed++) {
        const { q, target, pieces, canTurn } = roll(tier, seed);
        const solution = solveFill(target, pieces, canTurn)!;
        const cells = solution.flatMap((s) => covered(pieces[s.piece]!.kind, s.turn, s.x, s.y));
        expect(cells.sort((a, b) => a - b)).toEqual(target);
        expect(pieces.length).toBe([3, 4, 7][tier - 1]);
        if (tier < 3) expect(solution.length).toBe(tier + 2);
        expect(canTurn).toBe(tier > 1);
        expect(activity.validateAnswer(q, "full").correct).toBe(true);
        expect(activity.validateAnswer(q, "stuck").correct).toBe(false);
      }
    }
  });

  it("notices a gap that no shape can fill", () => {
    const square: FillPiece = { id: "p1", kind: "square", turn: 0, colour: 0 };
    expect(anyFits(new Set(covered("tri", 0, 0, 0)), [square], true)).toBe(false);
    expect(anyFits(new Set(covered("square", 0, 0, 0)), [square], false)).toBe(true);
  });

  it("shows every picture, in English and French", () => {
    for (const tier of [1, 2, 3]) {
      const pictures = new Set<string>();
      for (let seed = 1; seed <= 60; seed++) {
        const { q, picture } = roll(tier, seed);
        pictures.add(picture);
        for (const lang of ["en", "fr"] as const) {
          const shown = JSON.stringify(activity.toPresentation!(q, lang).presentation);
          expect(shown).not.toMatch(/undefined|NaN|§|\{thing\}/);
        }
      }
      expect(pictures.size).toBe(3);
    }
  });
});
