import { runConformance } from "@learncoreskills/activity-kit";
import { describe, expect, it } from "vitest";

import { judgeUndo, undoCases, undoSlips, type UndoCase, type UndoJob, type UndoPick } from "../../../../shared/world-games/undodoubler";
import activity from "./index";

const roll = (tier: number, seed: number) => activity.generateQuestion(tier, seed);
const TIERS = [1, 2, 3];

/** The way back found by trying every number forwards through each machine, the last machine first. */
function solve({ machines, out }: UndoCase): UndoPick[] {
  let value = out;
  return [...machines].reverse().map((machine): UndoPick => {
    const n = Array.from({ length: 20 }, (_, i) => i + 1).find((x) => (machine === "double" ? x + x === value : value + value === x))!;
    value = n;
    return { job: machine === "double" ? "halve" : "double", n };
  });
}

describe("syllabus-g1-doubles-and-halves", () => {
  it("passes conformance", () => {
    expect(runConformance(activity, { folderName: "syllabus-g1-doubles-and-halves" }).failures).toEqual([]);
  });

  it("rolls every doubling and halving case of each tier, within 20", () => {
    for (const tier of TIERS) {
      const seen = new Set<string>();
      for (let seed = 1; seed <= 300; seed++) {
        const q = roll(tier, seed);
        const p = q["payload"] as unknown as UndoCase;
        expect(p.machines.length).toBe(tier === 3 ? 2 : 1);
        const picks = solve(p);
        for (const n of [p.out, ...picks.map((x) => x.n)]) expect(Number.isInteger(n) && n >= 2 && n <= 20).toBe(true);
        expect(judgeUndo(p.machines, p.out, picks)).toBe("right");
        seen.add(`${p.machines.join("+")}:${p.out}`);
        expect(activity.validateAnswer(q, "right").correct).toBe(true);
        for (const slip of undoSlips(p.machines.length)) expect(activity.validateAnswer(q, slip).correct).toBe(false);
      }
      expect(seen.size).toBe(undoCases(tier).length);
    }
  });

  it("accepts only one way back", () => {
    const moves = (["double", "halve"] as UndoJob[]).flatMap((job) => Array.from({ length: 20 }, (_, i) => ({ job, n: i + 1 })));
    for (const tier of TIERS) {
      for (const puzzle of undoCases(tier)) {
        const ways = puzzle.machines.length === 1 ? moves.map((a) => [a]) : moves.flatMap((a) => moves.map((b) => [a, b]));
        const verdicts = ways.map((w) => judgeUndo(puzzle.machines, puzzle.out, w));
        expect(verdicts.filter((v) => v === "right").length).toBe(1);
        expect([...new Set(verdicts)].sort()).toEqual(["right", ...undoSlips(puzzle.machines.length)].sort());
      }
    }
  });

  it("names the usual slips", () => {
    expect(judgeUndo(["double"], 14, [{ job: "double", n: 7 }])).toBe("job");
    expect(judgeUndo(["double"], 14, [{ job: "halve", n: 14 }])).toBe("same");
    expect(judgeUndo(["halve"], 7, [{ job: "double", n: 12 }])).toBe("number");
    expect(judgeUndo(["double", "double"], 12, [{ job: "halve", n: 6 }, { job: "halve", n: 6 }])).toBe("stop");
  });

  it("speaks English and French", () => {
    for (const tier of TIERS) {
      for (let seed = 1; seed <= 30; seed++) {
        for (const lang of ["en", "fr"] as const) {
          expect(JSON.stringify(activity.toPresentation!(roll(tier, seed), lang).presentation)).not.toMatch(/undefined|§/);
        }
      }
    }
  });
});
