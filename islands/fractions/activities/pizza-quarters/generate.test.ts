import { runConformance } from "@learncoreskills/activity-kit";
import { describe, expect, it } from "vitest";

import { area } from "../../../../shared/fractopia-games/foldFlat.js";
import { WHOLE, boxAnswer, fillings, slicePoints, type PizzaBoxPayload } from "../../../../shared/fractopia-games/pizzaBox.js";
import activity from "./index";

describe("pizza-quarters", () => {
  it("passes conformance", () => {
    expect(runConformance(activity, { folderName: "pizza-quarters" }).failures).toEqual([]);
  });

  it("accepts only equal slices, one per friend, with the right name", () => {
    for (const tier of [1, 2, 3]) {
      const friendsSeen = new Set<number>();
      const tables = new Set<string>();
      for (let seed = 1; seed <= 80; seed++) {
        const q = activity.generateQuestion(tier, seed);
        const p = q["payload"] as PizzaBoxPayload;
        friendsSeen.add(p.friends);
        tables.add(p.sizes.join(" "));
        const right = Array<number>(p.friends).fill(WHOLE / p.friends);
        expect(p.sizes).toContain(WHOLE / p.friends);
        expect(q.correctId).toBe(boxAnswer(right, p.friends === 2 ? "h" : "q"));
        expect(activity.validateAnswer(q, boxAnswer(right, p.friends === 2 ? "q" : "h")).correct).toBe(false);
        for (const filling of fillings(p.sizes)) {
          expect(filling.reduce((a, b) => a + b, 0)).toBe(WHOLE);
          for (const name of ["h", "q"] as const) {
            const id = boxAnswer(filling, name);
            expect(q.optionIds).toContain(id);
            if (id !== q.correctId) expect((q["misconception"] as Record<string, string>)[id]).toBeDefined();
          }
        }
      }
      expect([...friendsSeen].sort()).toEqual([2, 4]);
      expect(tables.size).toBeGreaterThan(1);
    }
  });

  it("draws every slice at its true share of the box", () => {
    for (const shape of ["round", "pan"] as const) {
      const whole = area(slicePoints(shape, 0, WHOLE));
      for (const units of [30, 20, 15, 12, 10]) {
        // A round slice is drawn with one straight edge per sixtieth, the same for the whole box.
        expect(area(slicePoints(shape, 0, units)) / whole).toBeCloseTo(units / WHOLE, 6);
        expect(area(slicePoints(shape, 15, units)) / whole).toBeCloseTo(units / WHOLE, 6);
      }
    }
  });

  it("gets harder: more sizes to tell apart, then a long box", () => {
    const tables = [1, 2, 3].map((tier) => activity.generateQuestion(tier, 1)["payload"] as PizzaBoxPayload);
    expect(tables.map((p) => p.sizes.length)).toEqual([2, 4, 5]);
    expect(tables.map((p) => p.shape)).toEqual(["round", "round", "pan"]);
  });
});
