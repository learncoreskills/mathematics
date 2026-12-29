import { runConformance } from "@learncoreskills/activity-kit";
import { describe, expect, it } from "vitest";

import { canLay, HOMES, judgePen, onTurtle, straightOn, type PenBoard } from "../../../../shared/world-games/pensticks";
import activity from "./index";

type Payload = PenBoard & { solution: number[] };

describe("side-tapper", () => {
  it("passes conformance", () => {
    expect(runConformance(activity, { folderName: "side-tapper" }).failures).toEqual([]);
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

  it("always has a pen that can be laid and has the number of sides on the sign", () => {
    for (const tier of [1, 2, 3]) {
      const signs = new Set<number>();
      for (let seed = 1; seed <= 200; seed++) {
        const p = activity.generateQuestion(tier, seed)["payload"] as Payload;
        const path = p.solution;
        signs.add(p.n);
        // Every stick is one side, with a corner at every joint.
        expect(path.length).toBe(p.n);
        expect(judgePen(p, path)).toBe("pen");
        for (const [i, next] of [...path.slice(1), path[0]!].entries()) {
          const laid = path.slice(0, i + 1);
          expect(canLay(laid, next, p.size)).toBe(true);
          expect(straightOn(laid, next, p.size)).toBe(false);
          expect(onTurtle(p, path[i]!, next)).toBe(false);
        }
      }
      expect([...signs].sort()).toEqual(tier === 1 ? [3, 4] : tier === 2 ? [4, 5] : [5, 6]);
    }
  });

  it("mixes the number on the sign from the very first seeds", () => {
    for (const tier of [1, 2, 3]) {
      const signs = [1, 2].map((seed) => (activity.generateQuestion(tier, seed)["payload"] as Payload).n);
      expect(new Set(signs).size).toBe(2);
    }
  });

  it("has a 3-sided pen for every place the turtle can sit in tier 1", () => {
    for (const turtle of HOMES[4]!) {
      const board: PenBoard = { size: 4, n: 3, turtle };
      let pens = 0;
      for (let a = 0; a < 16; a++)
        for (let b = 0; b < 16; b++)
          for (let c = 0; c < 16; c++) {
            const loop = [a, b, c];
            const laid = canLay([a], b, 4) && canLay([a, b], c, 4) && !straightOn([a, b], c, 4) && canLay(loop, a, 4) && !straightOn(loop, a, 4);
            const clear = !onTurtle(board, a, b) && !onTurtle(board, b, c) && !onTurtle(board, c, a);
            if (laid && clear && judgePen(board, loop) === "pen") pens++;
          }
      // Each triangle is met six times (three starts, two ways round).
      expect(pens / 6).toBeGreaterThan(5);
    }
  });

  it("refuses a stick that goes straight on, also when closing the pen", () => {
    expect(straightOn([0, 1], 2, 4)).toBe(true);
    expect(straightOn([0, 1], 5, 4)).toBe(false);
    // The closing stick lines up with the last stick, then with the first one.
    expect(straightOn([0, 2, 10, 9], 0, 4)).toBe(false);
    expect(straightOn([0, 2, 10, 5], 0, 4)).toBe(true);
    expect(straightOn([1, 2, 10, 8, 4], 1, 4)).toBe(false);
    expect(straightOn([1, 2, 10, 8, 0], 1, 4)).toBe(true);
  });

  it("names what is wrong with a pen", () => {
    const board: PenBoard = { size: 4, n: 4, turtle: [0, 0] };
    expect(judgePen(board, [0, 2, 10, 8])).toBe("pen");
    expect(judgePen(board, [0, 2, 8])).toBe("few");
    expect(judgePen({ ...board, n: 3 }, [0, 2, 10, 8])).toBe("many");
    expect(judgePen({ ...board, turtle: [2, 0] }, [0, 1, 5, 4])).toBe("out");
    expect(onTurtle(board, 0, 5)).toBe(true);
    expect(onTurtle(board, 0, 1)).toBe(false);
  });

  it("refuses sticks that cross or fold back", () => {
    expect(canLay([0, 5, 1], 4, 4)).toBe(false);
    expect(canLay([0, 2], 1, 4)).toBe(false);
    expect(canLay([0, 1], 0, 4)).toBe(false);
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
