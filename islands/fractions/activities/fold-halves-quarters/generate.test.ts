import { runConformance } from "@learncoreskills/activity-kit";
import { describe, expect, it } from "vitest";

import { area } from "../../../../shared/fractopia-games/foldFlat.js";
import { QUARTER_SHAPES, foldTwice, pieceShape, type QuarterPayload } from "../../../../shared/fractopia-games/quarterFold.js";
import activity from "./index";

/** Every pair of folds the child can make. */
function allFolds(p: QuarterPayload) {
  const places = p.angles.flatMap((angle) => Array.from({ length: p.reach[1] - p.reach[0] + 1 }, (_, i) => ({ angle, at: p.reach[0] + i })));
  return places.flatMap((first) => places.map((second) => ({ first, second, ...foldTwice(p, first, second) })));
}

describe("fold-halves-quarters", () => {
  it("passes conformance", () => {
    expect(runConformance(activity, { folderName: "fold-halves-quarters" }).failures).toEqual([]);
  });

  it("gives quarters only for 4 equal parts that fill the pastry, with both folds in the middle", () => {
    for (const tier of [1, 2, 3]) {
      const orders = new Set<string>();
      for (let seed = 1; seed <= 60; seed++) {
        const p = activity.generateQuestion(tier, seed)["payload"] as QuarterPayload;
        orders.add(`${p.shape} ${p.target}`);
        const all = allFolds(p);
        const good = all.filter((f) => f.verdict === "quarter");
        expect(good.length, `${p.shape} ${p.target}`).toBeGreaterThan(0);
        expect(all.some((f) => f.verdict === "uneven")).toBe(true);
        const whole = area(QUARTER_SHAPES[p.shape]);
        for (const f of good) {
          expect([f.first.at, f.second.at]).toEqual([0, 0]);
          expect(f.parts).toHaveLength(4);
          for (const part of f.parts) expect(area(part) / whole).toBeCloseTo(0.25, 2);
          if (p.target !== null) for (const part of f.parts) expect(pieceShape(part)).toBe(p.target);
        }
        // The line never starts in the right place.
        for (const s of p.start) expect(s.at).not.toBe(0);
      }
      expect(orders.size).toBeGreaterThan(1);
    }
  });

  it("makes the top tier care about the shape of the quarters", () => {
    for (let seed = 1; seed <= 30; seed++) {
      const p = activity.generateQuestion(3, seed)["payload"] as QuarterPayload;
      expect(allFolds(p).some((f) => f.verdict === "shape")).toBe(true);
    }
  });

  it("knows that folding a round or diamond pastry the same way twice is not quarters", () => {
    for (const shape of ["circle", "diamond"] as const) {
      const p: QuarterPayload = { shape, turn: 0, angles: [0, 90], step: 0.25, reach: [-2, 2], start: [{ angle: 0, at: 1 }, { angle: 0, at: 1 }], target: null };
      expect(foldTwice(p, { angle: 0, at: 0 }, { angle: 0, at: 0 }).verdict).toBe("uneven");
      expect(foldTwice(p, { angle: 0, at: 0 }, { angle: 90, at: 0 }).verdict).toBe("quarter");
    }
  });

  it("shows words, reasons and hints in both languages", () => {
    for (const lang of ["en", "fr"] as const) {
      for (let seed = 1; seed <= 60; seed++) {
        const q = activity.generateQuestion((seed % 3) + 1, seed);
        const { presentation, correctAnswer } = activity.toPresentation!(q, lang);
        expect(activity.validateAnswer(q, correctAnswer).correct).toBe(true);
        if (presentation.kind !== "choice") throw new Error("expected a choice question");
        const { ui } = presentation.scene as unknown as { ui: Record<string, string> };
        const reasons = JSON.parse(ui["reasonFor"]!) as Record<string, string>;
        expect(Object.keys(reasons)).toHaveLength(q.optionIds!.length - 1);
        expect(ui["hint.1"] && ui["hint.2"] && ui["hint.3"]).toBeTruthy();
        expect(JSON.stringify(presentation)).not.toMatch(/undefined|NaN|\{[a-z]+\}|[qo]\.qf|q\.quarter/);
      }
    }
  });

  it("never says the name of the part before the child chooses it", () => {
    for (const lang of ["en", "fr"] as const) {
      for (const tier of [1, 2, 3]) {
        for (let seed = 1; seed <= 30; seed++) {
          const { presentation } = activity.toPresentation!(activity.generateQuestion(tier, seed), lang);
          if (presentation.kind !== "choice") throw new Error("expected a choice question");
          const { ui } = presentation.scene as unknown as { ui: Record<string, string> };
          // The name tag to choose and the praise after a right answer are the only places for the word.
          const before = Object.entries(ui).filter(([key]) => key !== "qfTagQuarter" && key !== "right");
          expect(JSON.stringify([presentation.prompt, before])).not.toMatch(/quarter\b|quarters|\bquarts?\b/i);
        }
      }
    }
  });

  it("does not give the same order twice running", () => {
    for (const tier of [1, 2, 3]) {
      const orders = activity.createSession(tier, 7, { questionCount: 12 }).questions.map((q) => {
        const p = q["payload"] as QuarterPayload;
        return `${p.shape} ${p.target}`;
      });
      orders.slice(1).forEach((order, i) => expect(order).not.toBe(orders[i]));
    }
  });
});
