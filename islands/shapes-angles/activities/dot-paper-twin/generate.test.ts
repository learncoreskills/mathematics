import { runConformance } from "@learncoreskills/activity-kit";
import { describe, expect, it } from "vitest";

import { PEN_FIGURES, judgeCopy, onPaper, penDots, type Dot, type PenMove } from "../../../../shared/world-games/pencopy";

import activity from "./index";

const roll = (tier: number, seed: number) => {
  const q = activity.generateQuestion(tier, seed);
  return { q, ...(q["payload"] as { figure: string; moves: PenMove[]; modelStart: Dot; copyStart: Dot; arrows: PenMove[] }) };
};

const SEEDS = Array.from({ length: 60 }, (_, i) => i + 1);
const slanted = (m: PenMove): boolean => m.length === 2;

describe("dot-paper-twin", () => {
  it("passes conformance", () => {
    expect(runConformance(activity, { folderName: "dot-paper-twin" }).failures).toEqual([]);
  });

  it("can always be copied with the offered arrows, on the paper", () => {
    for (const tier of [1, 2, 3]) {
      for (const seed of SEEDS) {
        const { q, moves, modelStart, copyStart, arrows } = roll(tier, seed);
        expect(penDots(modelStart, moves).every(onPaper)).toBe(true);
        expect(penDots(copyStart, moves).every(onPaper)).toBe(true);
        expect(moves.every((m) => arrows.includes(m))).toBe(true);
        expect(judgeCopy(copyStart, moves, moves)).toBe("right");
        expect(activity.validateAnswer(q, "right").correct).toBe(true);
        for (const slip of ["mirror", "missing", "extra", "other"]) expect(activity.validateAnswer(q, slip).correct).toBe(false);
      }
    }
  });

  it("gets harder: straight lines, then slanted lines, then a star on another dot", () => {
    for (const seed of SEEDS) {
      const [a, b, c] = [roll(1, seed), roll(2, seed), roll(3, seed)];
      expect(a.moves.some(slanted)).toBe(false);
      expect(b.moves.some(slanted)).toBe(true);
      expect(c.moves.some(slanted)).toBe(true);
      expect(a.copyStart).toEqual(a.modelStart);
      expect(b.copyStart).toEqual(b.modelStart);
      expect(c.copyStart).not.toEqual(c.modelStart);
      expect(c.moves.length).toBeGreaterThanOrEqual(12);
    }
  });

  it("varies the picture within every tier", () => {
    for (const tier of [1, 2, 3]) {
      expect(new Set(SEEDS.map((s) => roll(tier, s).figure)).size).toBe(PEN_FIGURES[tier - 1]!.length);
    }
  });

  it("offers many different pictures, and the first two samples of a tier differ", () => {
    expect(PEN_FIGURES[0]!.length).toBeGreaterThanOrEqual(8);
    expect(PEN_FIGURES[1]!.length).toBeGreaterThanOrEqual(8);
    for (const tier of [1, 2, 3]) expect(roll(tier, 1).figure).not.toBe(roll(tier, 2).figure);
  });

  it("draws the whole deck of the flag boat, so its hull closes", () => {
    const boat = PEN_FIGURES[2]!.find((f) => f.id === "flagboat")!;
    const dots = penDots([2, 1], boat.moves);
    const lines = new Set(dots.slice(1).map((d, i) => [String(dots[i]), String(d)].sort().join(" ")));
    for (let x = 0; x < 4; x++) expect(lines.has(`${x},1 ${x + 1},1`)).toBe(true);
    // The hull under the deck: from the left tip, down, along the keel and up to the right tip.
    for (const line of ["0,1 1,0", "1,0 2,0", "2,0 3,0", "3,0 4,1"]) expect(lines.has(line)).toBe(true);
  });

  it("never draws a line twice in a model", () => {
    for (const { moves } of PEN_FIGURES.flat()) {
      const dots = penDots([0, 0], moves);
      const lines = dots.slice(1).map((d, i) => [String(dots[i]), String(d)].sort().join(" "));
      expect(new Set(lines).size).toBe(moves.length);
    }
  });

  it("judges the lines drawn, not the order, and names the slip", () => {
    const square: PenMove[] = ["R", "R", "U", "L", "L", "D"];
    expect(judgeCopy([2, 0], square, ["U", "R", "R", "D", "L", "L"])).toBe("right");
    expect(judgeCopy([2, 0], square, ["L", "L", "U", "R", "R", "D"])).toBe("mirror");
    expect(judgeCopy([2, 0], square, ["R", "R", "U"])).toBe("missing");
    expect(judgeCopy([2, 0], square, [...square, "L"])).toBe("extra");
    expect(judgeCopy([2, 0], square, ["R", "U"])).toBe("other");
  });
});
