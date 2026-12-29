import { runConformance } from "@learncoreskills/activity-kit";
import { describe, expect, it } from "vitest";

import activity from "./index";

describe("heavy-light-bins", () => {
  it("passes conformance", () => {
    expect(runConformance(activity, { folderName: "heavy-light-bins" }).failures).toEqual([]);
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

  it("sends every load to the crate that matches its weight beside the brick", () => {
    for (const tier of activity.manifest.tiers as number[]) {
      const answers = new Set<string>();
      for (let seed = 1; seed <= 200; seed++) {
        const q = activity.generateQuestion(tier, seed);
        const { loads, brick } = q["payload"] as { loads: { id: string; size: number; weight: number }[]; brick: number };
        const crates = loads.map((x) => (x.weight > brick ? "heavier" : x.weight < brick ? "lighter" : "same"));
        expect(q.correctId).toBe(loads.map((x, i) => `${x.id}=${crates[i]!}`).join(","));
        // one crate for everything never wins
        expect(new Set(crates).size).toBeGreaterThan(1);
        if (tier < 3) expect(crates).not.toContain("same");
        else expect(crates).toContain("same");
        // from tier 2, sorting by size gives a wrong answer for at least one load
        if (tier > 1) expect(loads.some((x, i) => (x.size === 3 && crates[i] === "lighter") || (x.size === 1 && crates[i] === "heavier"))).toBe(true);
        answers.add(crates.join());
      }
      expect(answers.size).toBeGreaterThanOrEqual(6);
    }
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
