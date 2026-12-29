import { runConformance } from "@learncoreskills/activity-kit";
import { describe, expect, it } from "vitest";

import { cutterCode, pieceSizes, shapeKey, type CutterPickPayload } from "../../../../shared/fractopia-games/cutterPick.js";
import activity from "./index";

/** Whether every piece is one connected shape. */
function joined(cells: number[], cols: number): boolean {
  return pieceSizes(cells).every((size, piece) => {
    const seen = new Set<number>([cells.indexOf(piece)]);
    for (const i of seen) {
      for (const j of [i - cols, i + cols, i % cols > 0 ? i - 1 : -1, i % cols < cols - 1 ? i + 1 : -1]) {
        if (cells[j] === piece) seen.add(j);
      }
    }
    return seen.size === size;
  });
}

describe("syllabus-g2-thirds-quarters-fifths", () => {
  it("passes conformance", () => {
    expect(runConformance(activity, { folderName: "syllabus-g2-thirds-quarters-fifths" }).failures).toEqual([]);
  });

  it("always has exactly the cutters that make each named share", () => {
    const named = [new Set<number>(), new Set<number>(), new Set<number>()];
    const prompts = new Set<string>();
    for (const tier of [1, 2, 3]) {
      for (let seed = 1; seed <= 300; seed++) {
        const q = activity.generateQuestion(tier, seed);
        const p = q["payload"] as CutterPickPayload;
        const wants = q.correctId!.split("+").map((code) => Number.parseInt(code, 10));
        prompts.add(q["promptKey"] as string);
        expect(wants.length).toBe(p.loaves);
        expect(p.loaves).toBe(tier === 3 ? 2 : 1);
        expect(p.cutters.length).toBe(tier === 3 ? 6 : 4);
        const codes = p.cutters.map(cutterCode);
        for (const n of wants) {
          named[tier - 1]!.add(n);
          const needed = wants.filter((w) => w === n).length;
          expect(codes.filter((c) => c === `${n}e`).length, `${tier}/${seed}`).toBe(needed);
          // The piece count alone never gives it away: an unfair cutter has the same count.
          expect(codes).toContain(`${n}u`);
        }
        for (const cut of p.cutters) {
          expect(cut.length).toBe(p.cols * p.rows);
          expect(joined(cut, p.cols), `${tier}/${seed}`).toBe(true);
        }
        expect(new Set(p.cutters.map((c) => shapeKey(c, p.cols))).size, `${tier}/${seed}`).toBe(p.cutters.length);
        expect(activity.validateAnswer(q, q.correctId!).correct).toBe(true);
      }
    }
    expect([...named[0]!].sort()).toEqual([2, 3, 4]);
    expect([...named[1]!].sort()).toEqual([2, 3, 4, 5]);
    expect([...named[2]!].sort()).toEqual([2, 3, 4, 5]);
    expect([...prompts].sort()).toEqual(["cutterPick", "cutterPickOne", "cutterPickSame", "cutterPickTwo"]);
  });
});
