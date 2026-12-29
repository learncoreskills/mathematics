import { runConformance } from "@learncoreskills/activity-kit";
import { describe, expect, it } from "vitest";

import { goodStamps, judgeStamp, kindOf, type StampRule } from "../../../../shared/world-games/stamp.js";
import activity from "./index";

describe("pattern-maker", () => {
  it("passes conformance", () => {
    expect(runConformance(activity, { folderName: "pattern-maker" }).failures).toEqual([]);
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

  it("accepts only stamps that make a pattern no old flag has", () => {
    for (const tier of activity.manifest.tiers as number[]) {
      for (let seed = 1; seed <= 60; seed++) {
        const q = activity.generateQuestion(tier, seed);
        const rule = q["rule"] as StampRule;
        expect(rule.wall).toHaveLength(tier);
        expect(goodStamps(rule)).toContain(q.correctId);
        const oldKinds = rule.wall.map((shape) => kindOf([...shape]));
        expect(new Set(oldKinds).size).toBe(tier);
        for (const stamp of goodStamps(rule)) expect(oldKinds).not.toContain(kindOf(stamp.split(".")));
      }
    }
  });

  it("sees through new pictures, doubled parts and joining ends", () => {
    const rule: StampRule = { pieces: ["drum", "bell"], longest: 4, wall: ["AAB"] };
    expect(judgeStamp(rule, "bell.bell.drum")).toBe("same");
    expect(judgeStamp(rule, "drum.bell.drum")).toBe("join");
    expect(judgeStamp(rule, "drum.bell.drum.bell")).toBe("twice");
    expect(judgeStamp(rule, "drum.drum")).toBe("plain");
    // AAB on the wall: ABB is the same kind, only read from another start with the pictures swapped.
    expect(judgeStamp(rule, "drum.bell.bell")).toBe("join");
    expect(judgeStamp(rule, "drum.bell")).toBe("ok");
    expect(judgeStamp(rule, "drum.drum.bell.bell")).toBe("ok");
    expect(judgeStamp(rule, "drum.drum.drum.bell")).toBe("ok");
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
