import { runConformance } from "@learncoreskills/activity-kit";
import { describe, expect, it } from "vitest";

import activity from "./index";

describe("baseline-concrete-addition-subtraction", () => {
  it("passes conformance", () => {
    expect(runConformance(activity, { folderName: "baseline-concrete-addition-subtraction" }).failures).toEqual([]);
  });

  it("accepts its own correct answer", () => {
    const tier = activity.manifest.tiers[0]!;
    const q = activity.generateQuestion(tier, 1);
    const { correctAnswer } = activity.toPresentation!(q, "en");
    expect(activity.validateAnswer(q, correctAnswer).correct).toBe(true);
  });
});
