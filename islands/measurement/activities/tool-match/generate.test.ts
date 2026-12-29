import { runConformance } from "@learncoreskills/activity-kit";
import { describe, expect, it } from "vitest";

import { judgeToolPair, THINGS_FOR, TOOL_FOR, type ToolId, type ToolJob } from "../../../../shared/world-games/toolpairs";
import activity from "./index";

describe("tool-match", () => {
  it("passes conformance", () => {
    expect(runConformance(activity, { folderName: "tool-match" }).failures).toEqual([]);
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

  it("deals cards where each question has exactly one tool, for many seeds", () => {
    for (const tier of [1, 2, 3]) {
      const asked = new Set<string>();
      for (let seed = 1; seed <= 200; seed++) {
        const p = activity.generateQuestion(tier, seed)["payload"] as { jobs: ToolJob[]; tools: ToolId[]; open: boolean };
        expect(p.open).toBe(tier === 1);
        expect(p.jobs).toHaveLength(tier === 3 ? 4 : 3);
        expect(new Set(p.tools).size).toBe(p.tools.length);
        expect(p.tools).toHaveLength(tier === 3 ? 5 : 3);
        expect(new Set(p.jobs.map((j) => j.attr)).size).toBe(p.jobs.length);
        // tiers 1 and 2 show different things; tier 3 asks two questions about each of two things
        expect(new Set(p.jobs.map((j) => j.thing)).size).toBe(tier === 3 ? 2 : 3);
        for (const job of p.jobs) {
          asked.add(job.attr);
          expect(THINGS_FOR[job.attr]).toContain(job.thing);
          const fits = p.tools.filter((t) => judgeToolPair(job.attr, t, true) === "right");
          expect(fits).toEqual([TOOL_FOR[job.attr]]);
        }
      }
      expect([...asked].sort()).toEqual(["heat", "holds", "length", "weight"]);
    }
  });

  it("names the slip for a wrong yes and a wrong no", () => {
    expect(judgeToolPair("length", "scale", true)).toBe("mix_length_scale");
    expect(judgeToolPair("weight", "scale", false)).toBe("miss_weight");
    expect(judgeToolPair("weight", "ruler", false)).toBe("right");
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
