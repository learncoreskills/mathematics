import { runConformance } from "@learncoreskills/activity-kit";
import { describe, expect, it } from "vitest";

import activity from "./index";

type Payload = { shape: string; sum: string; prefilled: number; spots: number };
type Vars = { a: number; b: number; c: number };

const TIERS = [1, 2, 3] as const;

describe("draw-the-story", () => {
  it("passes conformance", () => {
    expect(runConformance(activity, { folderName: "draw-the-story" }).failures).toEqual([]);
  });

  it("wants a drawing that shows the story and the number it ends with", () => {
    for (const tier of TIERS) {
      const shapes = new Set<string>();
      for (let seed = 1; seed <= 400; seed++) {
        const q = activity.generateQuestion(tier, seed);
        const { shape, prefilled, spots } = q["payload"] as Payload;
        const { a, b, c } = q["vars"] as Vars;
        shapes.add(shape);
        // [dots drawn, dots crossed out, how many now]
        const [dots, crossed, now] =
          shape === "join" ? [a + b, 0, a + b]
          : shape === "leave" ? [a, b, a - b]
          : shape === "joinLeave" ? [a + b, c, a + b - c]
          : [a + c, b, a - b + c];
        const right = `${String(dots)}x${String(crossed)}n${String(now)}`;
        expect(q.correctId).toBe(right);
        expect(activity.validateAnswer(q, right).correct).toBe(true);
        expect(activity.validateAnswer(q, `${String(dots)}x${String(crossed)}n${String(now + 1)}`).correct).toBe(false);
        // The right number with no drawing is not enough.
        expect(activity.validateAnswer(q, `${String(prefilled)}x0n${String(now)}`).correct).toBe(false);
        expect(now).toBeGreaterThanOrEqual(1);
        expect(now).toBeLessThanOrEqual(tier === 1 ? 5 : 10);
        expect(dots).toBeLessThanOrEqual(Math.min(10, spots));
        expect(prefilled).toBe(tier === 1 ? a : 0);
        expect(Math.min(a, b)).toBeGreaterThanOrEqual(2);
        if (tier === 3) expect(c).toBeGreaterThanOrEqual(2);
        const ids = q["optionIds"] as string[];
        expect(new Set(ids).size).toBe(ids.length);
      }
      expect([...shapes].sort()).toEqual(tier === 3 ? ["joinLeave", "leaveJoin"] : ["join", "leave"]);
    }
  });

  it("speaks English and French with every word filled in", () => {
    for (const tier of TIERS) {
      for (let seed = 1; seed <= 60; seed++) {
        const q = activity.generateQuestion(tier, seed);
        for (const lang of ["en", "fr"] as const) {
          const shown = JSON.stringify(activity.toPresentation!(q, lang).presentation);
          expect(shown).not.toMatch(/undefined|§|\{[abc]\}|sk\.|q\.sketch|hint\.1\.drawn"/);
        }
      }
    }
  });
});
