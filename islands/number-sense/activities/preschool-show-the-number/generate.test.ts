import { runConformance } from "@learncoreskills/activity-kit";
import { describe, expect, it } from "vitest";

import activity from "./index";

describe("preschool-show-the-number", () => {
  it("passes conformance", () => {
    expect(runConformance(activity, { folderName: "preschool-show-the-number" }).failures).toEqual([]);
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

  it("asks for the numeral of exactly the animals shown, 0 to 20, harder by tier", () => {
    type Payload = { layout: string; things: { emoji: string }[]; rows?: number[]; spots?: number[]; target: { emoji: string } };
    const seen = [new Set<number>(), new Set<number>(), new Set<number>()];
    const layouts = new Set<string>();
    for (const tier of [1, 2, 3]) {
      for (let seed = 1; seed <= 400; seed++) {
        const q = activity.generateQuestion(tier, seed);
        const { layout, things, rows, spots, target } = q["payload"] as Payload;
        const n = things.filter((t) => t.emoji === target.emoji).length;
        expect(q.correctId).toBe(String(n));
        seen[tier - 1]!.add(n);
        layouts.add(layout);
        if (rows) expect(rows.reduce((a, b) => a + b, 0)).toBe(n);
        if (layout === "pond") {
          expect(things.length - n).toBeGreaterThanOrEqual(2);
          expect(things.length).toBeLessThanOrEqual(24);
          expect(new Set(spots).size).toBe(things.length);
        } else expect(things.length).toBe(n);
      }
    }
    const sorted = seen.map((s) => [...s].sort((a, b) => a - b));
    const range = (lo: number, hi: number): number[] => Array.from({ length: hi - lo + 1 }, (_, i) => lo + i);
    expect(sorted[0]).toEqual(range(0, 10));
    expect(sorted[1]).toEqual(range(10, 20));
    expect(sorted[2]).toEqual(range(11, 20));
    expect([...layouts].sort()).toEqual(["one", "pond", "rows", "two"]);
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
