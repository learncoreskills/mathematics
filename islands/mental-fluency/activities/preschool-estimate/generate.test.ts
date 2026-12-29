import { runConformance } from "@learncoreskills/activity-kit";
import { describe, expect, it } from "vitest";

import activity from "./index";

interface Payload {
  target: number;
  low: number;
  high: number;
  sample: number;
  clumps: number[];
  spots: { cell: number }[];
}

const roll = (tier: number, seed: number): Payload => activity.generateQuestion(tier, seed)["payload"] as Payload;

describe("preschool-estimate", () => {
  it("passes conformance", () => {
    expect(runConformance(activity, { folderName: "preschool-estimate" }).failures).toEqual([]);
  });

  it("accepts a checked close grab only", () => {
    for (const tier of activity.manifest.tiers as number[]) {
      for (let seed = 1; seed <= 40; seed++) {
        const q = activity.generateQuestion(tier, seed);
        expect(activity.validateAnswer(q, "good").correct).toBe(true);
        for (const wrong of ["few", "many", "judge"]) expect(activity.validateAnswer(q, wrong).correct).toBe(false);
      }
    }
  });

  it("can always be stopped inside the 'about' range", () => {
    for (const tier of activity.manifest.tiers as number[]) {
      for (let seed = 1; seed <= 200; seed++) {
        const { target, low, high, clumps, spots } = roll(tier, seed);
        expect([low, high]).toEqual([target - 2, target + 2]);
        // Room to overshoot, every car in its own place, and no clump big enough to jump over the range.
        expect(spots.length).toBeGreaterThan(high);
        expect(new Set(spots.map((s) => s.cell)).size).toBe(spots.length);
        expect(Math.max(...spots.map((s) => s.cell))).toBeLessThan(35);
        expect(Math.max(...clumps)).toBeLessThanOrEqual(high - low);
        expect(Math.min(...clumps)).toBeGreaterThanOrEqual(1);
      }
    }
  });

  it("takes help away tier by tier and varies the amount at the top", () => {
    const at = (tier: number) => Array.from({ length: 40 }, (_, seed) => roll(tier, seed + 1));
    expect(new Set(at(1).map((p) => `${p.target}/${p.sample}`))).toEqual(new Set(["10/10"]));
    expect(new Set(at(2).map((p) => `${p.target}/${p.sample}`))).toEqual(new Set(["10/5"]));
    expect(new Set(at(3).map((p) => `${p.target}/${p.sample}`))).toEqual(new Set(["10/0", "20/0"]));
  });

  it("speaks English and French", () => {
    for (let seed = 1; seed <= 12; seed++) {
      const q = activity.generateQuestion(3, seed);
      for (const lang of ["en", "fr"] as const) {
        const shown = JSON.stringify(activity.toPresentation!(q, lang).presentation);
        expect(shown).not.toMatch(/undefined|§|\{n\}/);
      }
    }
  });
});
