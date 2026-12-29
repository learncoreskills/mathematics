import { runConformance } from "@learncoreskills/activity-kit";
import { describe, expect, it } from "vitest";

import activity from "./index";

describe("syllabus-g1-recognises-coins-and-values", () => {
  it("passes conformance", () => {
    expect(runConformance(activity, { folderName: "syllabus-g1-recognises-coins-and-values" }).failures).toEqual([]);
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

  it("names every piece on the table, with a coin or note trap at every tier", () => {
    for (const tier of [1, 2, 3]) {
      const tables = new Set<string>();
      for (let seed = 1; seed <= 60; seed++) {
        const q = activity.generateQuestion(tier, seed);
        const { pieces, names } = q["payload"] as { pieces: { id: string; kind: string; value: number }[]; names: { id: string }[] };
        expect(q.correctId).toBe(pieces.map((p) => p.id).join("."));
        expect(pieces.length).toBe(tier === 1 ? 3 : tier === 2 ? 4 : 6);
        expect(names.length).toBe(pieces.length + (tier === 1 ? 0 : 1));
        expect(new Set(pieces.map((p) => p.id)).size).toBe(pieces.length);
        for (const p of pieces) expect(names.map((n) => n.id)).toContain(p.id);
        // two pieces share a number, so the number alone does not name them
        expect(new Set(pieces.map((p) => p.value)).size).toBeLessThan(pieces.length);
        tables.add(pieces.map((p) => p.id).sort().join(" "));
      }
      expect(tables.size).toBeGreaterThanOrEqual(6);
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
