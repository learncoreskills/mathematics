import { runConformance } from "@learncoreskills/activity-kit";
import { describe, expect, it } from "vitest";

import activity from "./index";

describe("syllabus-g4-compares-orders-fractions-different-denominators", () => {
  it("passes conformance", () => {
    expect(runConformance(activity, { folderName: "syllabus-g4-compares-orders-fractions-different-denominators" }).failures).toEqual([]);
  });

  it("accepts its own correct answer", () => {
    for (const tier of activity.manifest.tiers as number[]) {
      const q = activity.generateQuestion(tier, 1);
      const { correctAnswer } = activity.toPresentation!(q, "en");
      expect(activity.validateAnswer(q, correctAnswer).correct).toBe(true);
    }
  });

  it("rolls new numbers for new seeds", () => {
    const shown = new Set<string>();
    for (let seed = 1; seed <= 30; seed++) {
      const { presentation } = activity.toPresentation!(activity.generateQuestion(1, seed), "en");
      shown.add(JSON.stringify(presentation));
    }
    expect(shown.size).toBeGreaterThan(1);
  });
});
