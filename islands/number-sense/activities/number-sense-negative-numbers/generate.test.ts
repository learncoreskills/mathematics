import { runConformance } from "@learncoreskills/activity-kit";
import { describe, expect, it } from "vitest";

import activity from "./index";

describe("number-sense-negative-numbers", () => {
  it("passes conformance", () => {
    expect(runConformance(activity, { folderName: "number-sense-negative-numbers" }).failures).toEqual([]);
  });

  it("accepts its own correct answer", () => {
    const tier = activity.manifest.tiers[0]!;
    const q = activity.generateQuestion(tier, 1);
    const { correctAnswer } = activity.toPresentation!(q, "en");
    expect(activity.validateAnswer(q, correctAnswer).correct).toBe(true);
  });
});
