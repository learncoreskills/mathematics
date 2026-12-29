import { runConformance } from "@learncoreskills/activity-kit";
import { describe, expect, it } from "vitest";

import activity from "./index";

type Group = { kind: "frame" | "die" | "hand"; n: number; cells: number[] };

const roll = (tier: number, seed: number) => {
  const q = activity.generateQuestion(tier, seed);
  return { q, groups: (q["payload"] as { groups: Group[] }).groups };
};

describe("ten-frame-flash", () => {
  it("passes conformance", () => {
    expect(runConformance(activity, { folderName: "ten-frame-flash" }).failures).toEqual([]);
  });

  it("keys the number of things drawn: 1 to 5, then 6 to 10 as five and some", () => {
    for (const tier of [1, 2, 3]) {
      for (let seed = 1; seed <= 200; seed++) {
        const { q, groups } = roll(tier, seed);
        const total = groups.reduce((sum, g) => sum + g.cells.length, 0);
        expect(q.correctId).toBe(String(total));
        expect(activity.validateAnswer(q, String(total)).correct).toBe(true);
        expect(activity.validateAnswer(q, String(total + 1)).correct).toBe(false);
        for (const g of groups) expect(new Set(g.cells).size).toBe(g.n);
        if (tier < 3) {
          expect(groups.length).toBe(1);
          expect(total).toBeGreaterThanOrEqual(1);
          expect(total).toBeLessThanOrEqual(5);
          expect(groups[0]!.kind === "frame").toBe(tier === 1);
        } else {
          expect(total).toBeGreaterThanOrEqual(6);
          expect(total).toBeLessThanOrEqual(10);
          if (groups.length === 2) expect(groups.some((g) => g.n === 5)).toBe(true);
          else expect(groups[0]!.kind).toBe("frame");
        }
      }
    }
  });

  it("rolls every number and picture, with the five on either side", () => {
    for (const tier of [1, 2, 3]) {
      const answers = new Set<string>();
      for (let seed = 1; seed <= 100; seed++) answers.add(roll(tier, seed).q.correctId!);
      expect(answers.size).toBe(5);
    }
    const kinds = new Set<string>();
    let fiveOnRight = 0;
    for (let seed = 1; seed <= 200; seed++) {
      const { groups } = roll(3, seed);
      kinds.add(groups[0]!.kind);
      if (groups.length === 2 && groups[0]!.n !== 5) fiveOnRight++;
    }
    expect(kinds.size).toBe(3);
    expect(fiveOnRight).toBeGreaterThan(10);
  });

  it("speaks English and French", () => {
    for (const tier of [1, 2, 3]) {
      for (let seed = 1; seed <= 20; seed++) {
        const { q } = roll(tier, seed);
        for (const lang of ["en", "fr"] as const) {
          expect(JSON.stringify(activity.toPresentation!(q, lang).presentation)).not.toMatch(/undefined|§/);
        }
      }
    }
  });
});
