import { runConformance } from "@learncoreskills/activity-kit";
import { describe, expect, it } from "vitest";

import activity from "./index";

describe("preschool-name-shapes", () => {
  it("passes conformance", () => {
    expect(runConformance(activity, { folderName: "preschool-name-shapes" }).failures).toEqual([]);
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

  it("orders only basic shapes, always has them in the pile, and gets harder by tier", () => {
    for (const [tier, size] of [[1, 1], [2, 2], [3, 3]] as const) {
      const ordered = new Map<string, number>();
      for (let seed = 1; seed <= 200; seed++) {
        const q = activity.generateQuestion(tier, seed);
        const { order, pieces } = q["payload"] as { order: string[]; pieces: { kind: string; angle: number }[] };
        expect(order).toHaveLength(size);
        expect(q.correctId).toBe([...order].sort().join("+"));
        for (const kind of order) {
          expect(["circle", "triangle", "square"]).toContain(kind);
          expect(pieces.filter((p) => p.kind === kind).length).toBeGreaterThanOrEqual(order.filter((k) => k === kind).length);
          ordered.set(kind, (ordered.get(kind) ?? 0) + 1);
        }
        // the pile holds two of every basic shape, so counting it says nothing about the order
        for (const kind of ["circle", "triangle", "square"]) expect(pieces.filter((p) => p.kind === kind)).toHaveLength(2);
        expect(pieces).toHaveLength([6, 8, 9][tier - 1]!);
        if (tier === 1) expect(pieces.every((p) => p.angle === 0)).toBe(true);
      }
      expect([...ordered.keys()].sort()).toEqual(["circle", "square", "triangle"]);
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
