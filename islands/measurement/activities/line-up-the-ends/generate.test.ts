import { runConformance } from "@learncoreskills/activity-kit";
import { describe, expect, it } from "vitest";

import activity from "./index";

describe("line-up-the-ends", () => {
  it("passes conformance", () => {
    expect(runConformance(activity, { folderName: "line-up-the-ends" }).failures).toEqual([]);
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

  it("answers by true length, starts crooked, and gets harder by tier", () => {
    type Row = { id: string; len: number; start: number; curl?: number };
    for (const tier of [1, 2, 3]) {
      const answers = new Set<string>();
      for (let seed = 1; seed <= 200; seed++) {
        const q = activity.generateQuestion(tier, seed);
        const { rows, line, track } = q["payload"] as { rows: Row[]; line: number; track: number };
        const [a, b] = rows as [Row, Row];
        const wantLong = String(q["promptKey"]).endsWith("long");
        const truth = a.len === b.len ? "same" : (a.len > b.len) === wantLong ? "top" : "bottom";
        expect(q.correctId).toBe(truth);
        answers.add(truth);
        expect(a.start).not.toBe(b.start);
        expect(a.start + a.len).not.toBe(b.start + b.len);
        for (const r of rows) {
          expect(r.start).not.toBe(line);
          expect(r.start + r.len).toBeLessThanOrEqual(track);
        }
        const diff = Math.abs(a.len - b.len);
        if (tier === 1) expect(diff).toBeGreaterThanOrEqual(3);
        if (tier === 2) expect([0, 2]).toContain(diff);
        if (tier === 3) expect([0, 1]).toContain(diff);
        expect(rows.filter((r) => r.curl !== undefined)).toHaveLength(tier === 3 ? 1 : 0);
      }
      expect([...answers].sort()).toEqual(tier === 1 ? ["bottom", "top"] : ["bottom", "same", "top"]);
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
