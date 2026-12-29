import { runConformance } from "@learncoreskills/activity-kit";
import { describe, expect, it } from "vitest";

import activity from "./index";

interface Payload {
  plates: number[];
  given: number;
  shown: number;
  dots: boolean;
}

const tiers = activity.manifest.tiers as number[];

describe("preschool-neighbour-houses", () => {
  it("passes conformance", () => {
    expect(runConformance(activity, { folderName: "preschool-neighbour-houses" }).failures).toEqual([]);
  });

  it("asks for the numbers of the two other houses, counting up by one along the street", () => {
    for (const tier of tiers) {
      const givens = new Set<number>();
      for (let seed = 1; seed <= 300; seed++) {
        const q = activity.generateQuestion(tier, seed);
        const p = q["payload"] as Payload;
        givens.add(p.given);
        const first = p.shown - p.given;
        const answer = [0, 1, 2].filter((i) => i !== p.given).map((i) => first + i);
        expect(q.correctId).toBe(answer.join(">"));
        expect(first).toBeGreaterThanOrEqual(0);
        expect(first + 2).toBeLessThanOrEqual(tier === 1 ? 10 : 20);
        if (tier === 2) expect(p.shown).toBeGreaterThanOrEqual(9);
        expect(p.dots).toBe(tier === 1);
        expect(new Set(p.plates).size).toBe(tier === 1 ? 4 : 5);
        expect(p.plates).toEqual(expect.arrayContaining(answer));
        expect(p.plates).not.toContain(p.shown);
        for (const n of p.plates) expect(n >= 0 && n <= 20).toBe(true);
        expect(activity.validateAnswer(q, q.correctId!).correct).toBe(true);
        const slips = q["misconception"] as Record<string, string>;
        expect(activity.validateAnswer(q, [...answer].reverse().join(">")).correct).toBe(false);
        expect(slips[[...answer].reverse().join(">")]).toBe("swapped");
        for (const id of Object.keys(slips)) expect(activity.validateAnswer(q, id).correct).toBe(false);
      }
      expect([...givens].sort()).toEqual(tier === 3 ? [0, 2] : [1]);
    }
  });

  it("has no missing words in English and French", () => {
    for (const tier of tiers) {
      for (let seed = 1; seed <= 30; seed++) {
        const q = activity.generateQuestion(tier, seed);
        for (const lang of ["en", "fr"] as const) {
          const shown = JSON.stringify(activity.toPresentation!(q, lang).presentation);
          expect(shown).not.toMatch(/undefined|§|\{n\}|q\.next/);
        }
      }
    }
  });
});
