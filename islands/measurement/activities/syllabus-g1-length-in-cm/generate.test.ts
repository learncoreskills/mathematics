import { runConformance } from "@learncoreskills/activity-kit";
import { describe, expect, it } from "vitest";

import { BIG_ROOM, bigTruth, judgeBig, type BigUnit } from "../../../../shared/world-games/bigunit";
import activity from "./index";

type Scene = { len: number; sample: string; units: BigUnit[]; words: Record<string, string> };

const scene = (tier: number, seed: number) => {
  const q = activity.generateQuestion(tier, seed);
  return { q, s: (activity.toPresentation!(q, "en").presentation as unknown as { scene: Scene }).scene };
};

describe("syllabus-g1-length-in-cm", () => {
  it("passes conformance", () => {
    expect(runConformance(activity, { folderName: "syllabus-g1-length-in-cm" }).failures).toEqual([]);
  });

  it("asks for both true counts, with blocks that fill the ribbon exactly", () => {
    for (const tier of activity.manifest.tiers as number[]) {
      const answers = new Set<string>();
      const puzzles = new Set<string>();
      let equal = 0;
      let tallLonger = 0;
      for (let seed = 1; seed <= 200; seed++) {
        const { q, s } = scene(tier, seed);
        for (const u of s.units) expect(s.words[`cm_${u.colour}`] !== undefined).toBe(u.cm === 1);
        if (s.units[0]!.cm === s.units[1]!.cm) equal++;
        if (s.units.some((u) => u.tall && s.units.some((other) => other.cm < u.cm))) tallLonger++;
        const [a, b] = s.units as [BigUnit, BigUnit];
        expect(a.colour).not.toBe(b.colour);
        expect(s.len).toBeLessThanOrEqual(12);
        for (const u of s.units) expect(s.len % u.cm).toBe(0);
        expect(s.sample).toBe(tier === 1 ? "under" : "apart");
        if (tier === 1) {
          expect(a.cm).not.toBe(b.cm);
          expect(Math.min(a.cm, b.cm)).toBe(1);
          expect(a.tall || b.tall).toBe(false);
        } else {
          // exactly one block stands tall
          expect(a.tall).not.toBe(b.tall);
        }
        const right = `${String(s.len / a.cm)}/${String(s.len / b.cm)}`;
        expect(activity.validateAnswer(q, right).correct).toBe(true);
        for (const wrong of ["short", "past", "count", "guess"]) expect(activity.validateAnswer(q, wrong).correct).toBe(false);
        answers.add(bigTruth(s.units));
        puzzles.add(`${String(s.len)}:${[a.cm, b.cm].sort((x, y) => x - y).join(",")}`);
      }
      expect(answers.size).toBe(tier === 1 ? 2 : 3);
      expect(puzzles.size).toBeGreaterThanOrEqual(tier === 1 ? 5 : 8);
      if (tier === 2) {
        // the equal-length trap is occasional, and height does not give the answer away
        expect(equal).toBeGreaterThan(0);
        expect(equal).toBeLessThan(50);
        expect(tallLonger).toBeGreaterThan(30);
      } else {
        expect(equal).toBe(0);
      }
    }
  });

  it("needs full rows, right counts and a right guess", () => {
    const units: BigUnit[] = [
      { colour: "blue", cm: 1, tall: false },
      { colour: "orange", cm: 2, tall: false },
    ];
    expect(judgeBig("blue", [6, 3], [6, 3], 6, units)).toBe("6/3");
    expect(judgeBig("orange", [6, 3], [6, 3], 6, units)).toBe("guess");
    expect(judgeBig("same", [6, 3], [6, 3], 6, units)).toBe("guess");
    expect(judgeBig("blue", [5, 3], [6, 3], 6, units)).toBe("short");
    expect(judgeBig("blue", [6, 4], [6, 3], 6, units)).toBe("past");
    expect(judgeBig("blue", [6, 3], [6, 4], 6, units)).toBe("count");
    expect(BIG_ROOM).toBeGreaterThan(12);
  });

  it("speaks French", () => {
    for (let seed = 1; seed <= 12; seed++) {
      const q = activity.generateQuestion(2, seed);
      expect(JSON.stringify(activity.toPresentation!(q, "fr").presentation)).not.toContain("undefined");
    }
  });
});
