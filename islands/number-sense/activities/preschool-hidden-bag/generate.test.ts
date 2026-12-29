import { runConformance } from "@learncoreskills/activity-kit";
import { describe, expect, it } from "vitest";

import activity from "./index";

interface Payload {
  start: number;
  out: number;
  max: number;
}

const tiers = activity.manifest.tiers as number[];

describe("preschool-hidden-bag", () => {
  it("passes conformance", () => {
    expect(runConformance(activity, { folderName: "preschool-hidden-bag" }).failures).toEqual([]);
  });

  it("counts back from the start as marbles jump out, sometimes down to 0", () => {
    // Per tier: fewest and most at the start when marbles remain, and fewest and most that jump out.
    const ranges = [
      { start: [4, 5], out: [2, 3] },
      { start: [6, 9], out: [2, 4] },
      { start: [9, 12], out: [3, 5] },
    ];
    for (const tier of tiers) {
      const range = ranges[tier - 1]!;
      const answers = new Set<number>();
      const jumped = new Set<number>();
      let emptied = 0;
      for (let seed = 1; seed <= 300; seed++) {
        const q = activity.generateQuestion(tier, seed);
        const p = q["payload"] as Payload;
        const left = p.start - p.out;
        answers.add(left);
        jumped.add(p.out);
        expect(q.correctId).toBe(String(left));
        expect(p.out).toBeGreaterThanOrEqual(range.out[0]!);
        expect(p.out).toBeLessThanOrEqual(range.out[1]!);
        if (left === 0) emptied++;
        else {
          expect(p.start).toBeGreaterThanOrEqual(range.start[0]!);
          expect(p.start).toBeLessThanOrEqual(range.start[1]!);
        }
        expect(left).toBeGreaterThanOrEqual(0);
        expect(left).toBeLessThanOrEqual(p.max);
        expect(activity.validateAnswer(q, String(left)).correct).toBe(true);
        expect(activity.validateAnswer(q, String(p.start)).correct).toBe(false);
      }
      expect(answers.size).toBeGreaterThanOrEqual(4);
      // Every count of jumping marbles in the range turns up.
      expect(jumped.size).toBe(range.out[1]! - range.out[0]! + 1);
      expect(emptied).toBeGreaterThan(40);
      expect(emptied).toBeLessThan(120);
    }
  });

  it("names the slips: staying at the start and counting the wrong way", () => {
    for (let seed = 1; seed <= 100; seed++) {
      const q = activity.generateQuestion(2, seed);
      const p = q["payload"] as Payload;
      const tags = q["misconception"] as Record<string, string>;
      expect(tags[String(p.start)]).toBe("start");
      const wrongWay = p.start + p.out;
      if (wrongWay <= p.max) expect(tags[String(wrongWay)]).toBe("way");
    }
  });

  it("has no missing words in English and French", () => {
    for (const tier of tiers) {
      for (let seed = 1; seed <= 60; seed++) {
        const q = activity.generateQuestion(tier, seed);
        for (const lang of ["en", "fr"] as const) {
          const shown = JSON.stringify(activity.toPresentation!(q, lang).presentation);
          expect(shown).not.toMatch(/undefined|§|\{n\}|q\.marblebag|"mbag\./);
        }
      }
    }
  });
});
