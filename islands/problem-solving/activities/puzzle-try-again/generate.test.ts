import { runConformance } from "@learncoreskills/activity-kit";
import { describe, expect, it } from "vitest";

import { allWays, FIT_CASES, shapeKey, turned, type FitCase, type Shape } from "../../../../shared/world-games/wontfit.js";
import activity from "./index";

interface Payload {
  case: FitCase;
  start: Shape;
  holes: Shape[];
  first: number;
  turn: boolean;
  flip: boolean;
}

/** Every shape the child can make with the buttons this round offers. */
const reachable = (p: Payload): Set<string> => {
  const ways = p.flip ? allWays(p.start) : p.turn ? [0, 1, 2, 3].map((t) => turned(p.start, t)) : [p.start];
  return new Set(ways.map(shapeKey));
};

describe("puzzle-try-again", () => {
  it("passes conformance", () => {
    expect(runConformance(activity, { folderName: "puzzle-try-again" }).failures).toEqual([]);
  });

  it("has exactly one hole the piece can fill, and it never fits where it first failed as it was", () => {
    for (const tier of [1, 2, 3] as const) {
      const cases = new Set<string>();
      const answers = new Set<string>();
      for (let seed = 1; seed <= 150; seed++) {
        const q = activity.generateQuestion(tier, seed);
        const p = q["payload"] as Payload;
        cases.add(p.case);
        const can = reachable(p);
        const fits = p.holes.map((hole, i) => ({ i, key: shapeKey(hole) })).filter((h) => can.has(h.key));
        expect(fits.length).toBe(1);
        const right = fits[0]!;
        expect(q.correctId).toBe(`${String(right.i)}:${right.key}`);
        expect(shapeKey(p.holes[p.first]!)).not.toBe(shapeKey(p.start));
        expect(new Set(p.holes.map(shapeKey)).size).toBe(p.holes.length);
        if (p.case === "stay" || p.case === "flipstay") expect(p.first).toBe(right.i);
        if (p.case === "move" || p.case === "flipmove" || p.case === "spot") expect(p.first).not.toBe(right.i);
        expect(activity.validateAnswer(q, q.correctId!).correct).toBe(true);
        expect(activity.validateAnswer(q, "same").correct).toBe(false);
        if (p.holes.length > 1) answers.add(String(right.i));
      }
      expect([...cases].sort()).toEqual([...FIT_CASES[tier]].sort());
      expect(answers.size).toBeGreaterThan(2);
    }
  });

  it("speaks English and French", () => {
    for (const tier of [1, 2, 3]) {
      for (let seed = 1; seed <= 20; seed++) {
        const q = activity.generateQuestion(tier, seed);
        for (const lang of ["en", "fr"] as const) {
          const shown = JSON.stringify(activity.toPresentation!(q, lang).presentation);
          expect(shown).not.toMatch(/undefined|§|wf\.|q\.wontfit|ui\.title/);
        }
      }
    }
  });
});
