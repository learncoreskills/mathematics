import { runConformance } from "@learncoreskills/activity-kit";
import { describe, expect, it } from "vitest";

import activity from "./index";

type Payload = { mode: string; total: number; take: number; gone: number[]; box: number };

const RANGES = [
  [3, 5],
  [6, 8],
  [7, 10],
] as const;

describe("snack-nibbles", () => {
  it("passes conformance", () => {
    expect(runConformance(activity, { folderName: "snack-nibbles" }).failures).toEqual([]);
  });

  it("asks what will be left after eating, within each tier's range", () => {
    for (const tier of [1, 2, 3]) {
      const [lo, hi] = RANGES[tier - 1]!;
      const totals = new Set<number>();
      const answers = new Set<number>();
      for (let seed = 1; seed <= 400; seed++) {
        const q = activity.generateQuestion(tier, seed);
        const { mode, total, take, gone, box } = q["payload"] as Payload;
        const left = total - take;
        expect(mode).toBe(["show", "count", "lid"][tier - 1]);
        expect(q.correctId).toBe(String(left));
        expect(activity.validateAnswer(q, String(left)).correct).toBe(true);
        expect(activity.validateAnswer(q, String(left + 1)).correct).toBe(false);
        expect(total).toBeGreaterThanOrEqual(lo);
        expect(total).toBeLessThanOrEqual(hi);
        expect(take).toBeGreaterThanOrEqual(tier === 1 ? 1 : 2);
        expect(left).toBeGreaterThanOrEqual(tier === 1 ? 1 : 0);
        expect(left).toBeLessThanOrEqual(box);
        // Neither number of the story is ever the answer.
        expect(left).not.toBe(take);
        expect(left).not.toBe(total);
        expect(new Set(gone).size).toBe(take);
        for (const spot of gone) expect(spot).toBeLessThan(total);
        totals.add(total);
        answers.add(left);
      }
      expect(totals.size).toBe(hi - lo + 1);
      expect(answers.has(0)).toBe(tier > 1);
      expect(answers.size).toBe([4, 7, 9][tier - 1]);
    }
  });

  it("starts each tier with two different answers", () => {
    for (const tier of [1, 2, 3]) {
      expect(activity.generateQuestion(tier, 1).correctId).not.toBe(activity.generateQuestion(tier, 2).correctId);
    }
  });

  it("speaks English and French with every word filled in", () => {
    for (const tier of [1, 2, 3]) {
      for (let seed = 1; seed <= 30; seed++) {
        const q = activity.generateQuestion(tier, seed);
        for (const lang of ["en", "fr"] as const) {
          const shown = JSON.stringify(activity.toPresentation!(q, lang).presentation);
          expect(shown).not.toMatch(/undefined|§|\{[ab]\}|\{snack\}|nb\.|q\.nibbles/);
        }
      }
    }
  });
});
