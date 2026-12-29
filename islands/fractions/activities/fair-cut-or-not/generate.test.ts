import { runConformance } from "@learncoreskills/activity-kit";
import { describe, expect, it } from "vitest";

import { normalTurn, piecePoints, type CakeShape, type Point } from "../../../../shared/fractopia-games/cakeCheck.js";
import activity from "./index";

interface Payload {
  shape: CakeShape;
  height: number;
  sizes: number[];
  rots: number[];
  turns: boolean;
}

const area = (p: Point[]): number =>
  Math.abs(p.reduce((s, [x, y], i) => s + x * p[(i + 1) % p.length]![1] - p[(i + 1) % p.length]![0] * y, 0)) / 2;

describe("fair-cut-or-not", () => {
  it("passes conformance", () => {
    expect(runConformance(activity, { folderName: "fair-cut-or-not" }).failures).toEqual([]);
  });

  it("says fair exactly when the pieces are equal, with the odd piece in every position", () => {
    for (const tier of [1, 2, 3]) {
      const places = new Set<number>();
      for (let seed = 1; seed <= 400; seed++) {
        const q = activity.generateQuestion(tier, seed);
        const { shape, height, sizes, rots, turns } = q["payload"] as Payload;
        const areas = sizes.map((s) => area(piecePoints(shape, s, height)));
        const max = Math.max(...areas);
        const biggest = areas.flatMap((a, i) => (a > max - 1e-6 ? [i] : []));
        if (biggest.length === sizes.length) expect(q.correctId).toBe("fair");
        else {
          expect(q.correctId).toBe("unfair");
          expect(biggest).toHaveLength(1);
          places.add(biggest[0]!);
          // Clearly bigger, and all the others are equal.
          const others = areas.filter((_, i) => i !== biggest[0]);
          expect(Math.max(...others) - Math.min(...others)).toBeLessThan(1e-6);
          expect(max / others[0]!).toBeGreaterThan(1.1);
        }
        expect(sizes).toHaveLength(tier === 3 ? 3 : 2);
        expect(turns).toBe(tier > 1);
        const facing = new Set(rots.map((r) => normalTurn(shape, r)));
        if (tier === 1) expect(facing.size).toBe(1);
        else expect(facing.size).toBeGreaterThan(1);
      }
      expect([...places].sort()).toEqual(tier === 3 ? [0, 1, 2] : [0, 1]);
    }
  });

  it("makes about half the cakes fair, from the first seeds on", () => {
    for (const tier of [1, 2, 3]) {
      let fair = 0;
      for (let seed = 1; seed <= 600; seed++) if (activity.generateQuestion(tier, seed).correctId === "fair") fair++;
      expect(fair / 600).toBeGreaterThan(0.42);
      expect(fair / 600).toBeLessThan(0.58);
      // The reviewed samples are seeds 1 and 2.
      expect(activity.generateQuestion(tier, 1).correctId).toBe("fair");
      expect(activity.generateQuestion(tier, 2).correctId).toBe("unfair");
    }
  });

  it("gives a reason for every wrong answer and a hint, in both languages", () => {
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
        expect(JSON.stringify(presentation)).not.toMatch(/undefined|NaN|\{[a-z]+\}/);
      }
    }
  });
});
