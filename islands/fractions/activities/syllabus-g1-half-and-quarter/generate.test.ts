import { runConformance } from "@learncoreskills/activity-kit";
import { describe, expect, it } from "vitest";

import activity from "./index";

describe("syllabus-g1-half-and-quarter", () => {
  it("passes conformance", () => {
    expect(runConformance(activity, { folderName: "syllabus-g1-half-and-quarter" }).failures).toEqual([]);
  });

  it("accepts its own correct answer", () => {
    const tier = activity.manifest.tiers[0]!;
    const q = activity.generateQuestion(tier, 1);
    const { correctAnswer } = activity.toPresentation!(q, "en");
    expect(activity.validateAnswer(q, correctAnswer).correct).toBe(true);
  });
});
