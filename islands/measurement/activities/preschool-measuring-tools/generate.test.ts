import { runConformance } from "@learncoreskills/activity-kit";
import { describe, expect, it } from "vitest";

import { ASKS, TOOL_FOR, type ZoomJob, type ZoomTool } from "../../../../shared/world-games/zoomtool";
import activity from "./index";

describe("preschool-measuring-tools", () => {
  it("passes conformance", () => {
    expect(runConformance(activity, { folderName: "preschool-measuring-tools" }).failures).toEqual([]);
  });

  it("keys each job to the tool for its attribute, and no lazy strategy wins", () => {
    for (const tier of [1, 2, 3]) {
      const keys = new Set<string>();
      for (let seed = 1; seed <= 200; seed++) {
        const q = activity.generateQuestion(tier, seed);
        const { jobs, lenses } = q["payload"] as { jobs: ZoomJob[]; lenses: { id: ZoomTool }[] };
        const answer = (q.correctId ?? "").split(",") as ZoomTool[];
        keys.add(q.correctId ?? "");
        expect(jobs.length).toBe(tier + 1);
        expect(lenses.length).toBe(tier === 1 ? 3 : 4);
        expect(answer).toEqual(jobs.map((j) => TOOL_FOR[j.attr]));
        for (const [i, job] of jobs.entries()) {
          expect(ASKS[job.thing]).toContain(job.attr);
          expect(lenses.map((l) => l.id)).toContain(answer[i]);
        }
        // the same magnifier every time never wins
        expect(new Set(answer).size).toBeGreaterThan(1);
        // two things at every tier: from tier 2 one is asked about two ways, so the thing alone does not decide the tool
        expect(new Set(jobs.map((j) => j.thing)).size).toBe(2);
        if (tier === 3) expect(new Set(answer).size).toBe(3);
        expect(activity.validateAnswer(q, q.correctId ?? "").correct).toBe(true);
        expect(activity.validateAnswer(q, [...answer].reverse().join(",") + ",x").correct).toBe(false);
      }
      expect(keys.size).toBeGreaterThan(5);
    }
  });

  it("speaks English and French with no missing words", () => {
    for (const tier of [1, 2, 3]) {
      for (let seed = 1; seed <= 20; seed++) {
        const q = activity.generateQuestion(tier, seed);
        for (const lang of ["en", "fr"] as const) {
          const shown = JSON.stringify(activity.toPresentation!(q, lang).presentation);
          expect(shown).not.toMatch(/undefined|§|zm\./);
        }
      }
    }
  });
});
