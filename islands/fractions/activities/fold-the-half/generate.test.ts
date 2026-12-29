import { runConformance } from "@learncoreskills/activity-kit";
import { describe, expect, it } from "vitest";

import { FOLD_SHAPES, area, foldLine, judgeFold, marks, matches, matchingFolds, outline, reflect, sidePart, type FoldShape } from "../../../../shared/fractopia-games/foldFlat.js";
import activity from "./index";

interface Payload {
  shape: FoldShape;
  turn: number;
  crease: [number, number] | null;
}

/** Every verdict a child can reach by laying a corner on a dot. */
function verdicts({ shape, turn, crease }: Payload) {
  const poly = outline(shape, turn);
  const dots = marks(poly);
  return poly.flatMap((_, from) => dots.flatMap((__, to) => (to === from ? [] : [{ from, to, v: judgeFold(poly, from, to, crease) }])));
}

describe("fold-the-half", () => {
  it("passes conformance", () => {
    expect(runConformance(activity, { folderName: "fold-the-half" }).failures).toEqual([]);
  });

  it("can always be folded into two matching halves, and can also be folded badly", () => {
    for (const tier of [1, 2, 3]) {
      const shapes = new Set<string>();
      for (let seed = 1; seed <= 200; seed++) {
        const q = activity.generateQuestion(tier, seed);
        const payload = q["payload"] as Payload;
        shapes.add(payload.shape);
        const poly = outline(payload.shape, payload.turn);
        const all = verdicts(payload);
        expect(all.some((a) => a.v === "half")).toBe(true);
        expect(all.some((a) => a.v !== "half")).toBe(true);
        expect(payload.crease === null).toBe(tier < 3);
        expect(all.some((a) => a.v === "old")).toBe(tier === 3);
        // "half" is only said when the folded side lands exactly on the other one, with equal parts.
        for (const { from, to } of all.filter((a) => a.v === "half")) {
          const line = foldLine(marks(poly)[from]!, marks(poly)[to]!);
          const stays = sidePart(poly, line, -1);
          const flap = sidePart(poly, line, 1).map((p) => reflect(p, line));
          expect(area(flap)).toBeCloseTo(area(poly) / 2, 3);
          for (const p of flap) expect(stays.some((s) => Math.hypot(s[0] - p[0], s[1] - p[1]) < 0.5)).toBe(true);
        }
      }
      expect(shapes.size).toBeGreaterThanOrEqual(5);
    }
  });

  it("draws a real line of symmetry as the old fold, and leaves another one to find", () => {
    const shapes = new Set<string>();
    for (let seed = 1; seed <= 300; seed++) {
      const { shape, turn, crease } = activity.generateQuestion(3, seed)["payload"] as Payload;
      shapes.add(shape);
      const poly = outline(shape, turn);
      const [from, to] = crease!;
      expect(matches(poly, foldLine(poly[from]!, poly[to]!)), shape).toBe(true);
      expect(matchingFolds(poly).length, shape).toBeGreaterThan(1);
    }
    expect(shapes).toContain("hexagon");
    expect(matchingFolds(outline("hexagon", 0))).toHaveLength(6);
  });

  it("does not show the same sheet twice running", () => {
    expect((activity.generateQuestion(1, 1)["payload"] as Payload).shape).not.toBe((activity.generateQuestion(1, 2)["payload"] as Payload).shape);
    for (const tier of [1, 2, 3]) {
      for (let seed = 1; seed <= 20; seed++) {
        const shapes = activity.createSession(tier, seed, { questionCount: 30 }).questions.map((q) => (q["payload"] as Payload).shape);
        shapes.slice(1).forEach((shape, i) => expect(shape).not.toBe(shapes[i]));
      }
    }
  });

  it("does not take a rectangle's corner-to-opposite-corner fold as halves that match", () => {
    expect(judgeFold(outline("rectangle", 0), 0, 2, null)).toBe("sticks");
    expect(judgeFold(outline("square", 0), 0, 2, null)).toBe("half");
    expect(judgeFold(outline("rectangle", 0), 0, 4, null)).toBe("uneven");
  });

  it("keeps every dot far enough from the others to be tapped", () => {
    for (const shape of Object.keys(FOLD_SHAPES) as FoldShape[]) {
      const dots = marks(outline(shape, 0));
      dots.forEach((a, i) => {
        expect(Math.hypot(...a)).toBeLessThanOrEqual(90);
        for (const b of dots.slice(i + 1)) expect(Math.hypot(a[0] - b[0], a[1] - b[1]), shape).toBeGreaterThanOrEqual(36);
      });
      if (["square", "rectangle", "diamond", "hexagon", "gem"].includes(shape)) expect(matchingFolds(outline(shape, 0)).length).toBeGreaterThan(1);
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
        expect(JSON.stringify(presentation)).not.toMatch(/undefined|NaN|\{[a-z]+\}/);
      }
    }
  });
});
