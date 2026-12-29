import { runConformance } from "@learncoreskills/activity-kit";
import { describe, expect, it } from "vitest";

import activity from "./index";

type Group = { kind: "fireflies" | "die" | "hand"; n: number; cells: number[] };

const roll = (tier: number, seed: number) => {
  const q = activity.generateQuestion(tier, seed);
  return { q, groups: (q["payload"] as { groups: Group[] }).groups };
};

describe("preschool-flash-dots", () => {
  it("passes conformance", () => {
    expect(runConformance(activity, { folderName: "preschool-flash-dots" }).failures).toEqual([]);
  });

  it("keys the number of things drawn: 1 to 5 in one group, then 6 to 10 as five and some", () => {
    for (const tier of [1, 2, 3, 4]) {
      for (let seed = 1; seed <= 200; seed++) {
        const { q, groups } = roll(tier, seed);
        const total = groups.reduce((sum, g) => sum + g.cells.length, 0);
        expect(q.correctId).toBe(String(total));
        expect(activity.validateAnswer(q, String(total)).correct).toBe(true);
        expect(activity.validateAnswer(q, String(total + 1)).correct).toBe(false);
        for (const g of groups) expect(new Set(g.cells).size).toBe(g.n);
        if (tier <= 2) {
          expect(groups.length).toBe(1);
          expect(total).toBeGreaterThanOrEqual(1);
          expect(total).toBeLessThanOrEqual(5);
        } else {
          expect(groups.length).toBe(2);
          expect(total).toBeGreaterThanOrEqual(6);
          expect(total).toBeLessThanOrEqual(10);
          expect(groups.some((g) => g.n === 5)).toBe(true);
        }
        if (tier === 3) expect(groups[0]!.n).toBe(5);
      }
    }
  });

  it("rolls every number of each tier and puts the five on either side at the top", () => {
    for (const tier of [1, 2, 3, 4]) {
      const answers = new Set<string>();
      for (let seed = 1; seed <= 100; seed++) answers.add(roll(tier, seed).q.correctId!);
      expect(answers.size).toBe(5);
    }
    let right = 0;
    for (let seed = 1; seed <= 100; seed++) if (roll(4, seed).groups[0]!.n !== 5) right++;
    expect(right).toBeGreaterThan(10);
  });

  it("speaks English and French and gives a reason for every wrong number", () => {
    for (const tier of [1, 2, 3, 4]) {
      for (let seed = 1; seed <= 20; seed++) {
        const { q } = roll(tier, seed);
        const tags = q["misconception"] as Record<string, string>;
        expect(Object.keys(tags).length).toBe((q["optionIds"] as string[]).length - 1);
        for (const lang of ["en", "fr"] as const) {
          const shown = JSON.stringify(activity.toPresentation!(q, lang).presentation);
          expect(shown).not.toMatch(/undefined|§/);
        }
      }
    }
  });
});
