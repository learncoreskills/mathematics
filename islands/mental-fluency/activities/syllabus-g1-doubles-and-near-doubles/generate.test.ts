import { runConformance } from "@learncoreskills/activity-kit";
import { describe, expect, it } from "vitest";

import { bayTiers, judgeBays, type BayAsk, type BayCar, type BayPark } from "../../../../shared/world-games/doublebays";
import activity from "./index";

/** Parks every car at its smaller double, or every car at its bigger one. */
const solve = (cars: BayCar[], ask: BayAsk, side: "low" | "high"): BayPark[] =>
  cars.map(({ a, b }) => {
    const bay = side === "low" ? Math.min(a, b) : Math.max(a, b);
    return { bay, more: side === "low", ...(ask === "steps" && { double: 2 * bay }), value: ask === "missing" ? b : a + b };
  });

describe("syllabus-g1-doubles-and-near-doubles", () => {
  it("passes conformance", () => {
    expect(runConformance(activity, { folderName: "syllabus-g1-doubles-and-near-doubles" }).failures).toEqual([]);
  });

  it("offers both doubles of every car, accepts either, and refuses slips", () => {
    for (const tier of [1, 2, 3]) {
      const cfg = bayTiers(tier);
      for (let seed = 1; seed <= 200; seed++) {
        const q = activity.generateQuestion(tier, seed);
        const { bays, cars, ask } = q["payload"] as { bays: number[]; cars: BayCar[]; ask: BayAsk };
        expect(bays.length).toBe(cfg.bays);
        expect(cars.length).toBe(cfg.cars);
        expect(bays.at(-1)!).toBeLessThanOrEqual(10);
        for (const { a, b } of cars) {
          expect(Math.abs(a - b)).toBe(1);
          expect(bays).toContain(a);
          expect(bays).toContain(b);
        }
        expect(new Set(cars.map(({ a, b }) => a + b)).size).toBe(cars.length);
        if (ask === "missing") expect(new Set(cars.map((c) => c.a < c.b)).size).toBe(2);

        for (const side of ["low", "high"] as const) {
          const right = solve(cars, ask, side);
          expect(judgeBays(cars, right, ask)).toBe("right");
          const change = (part: BayPark): BayPark[] => right.map((p, i) => (i === 0 ? { ...p, ...part } : p));
          const far = bays.find((k) => k !== cars[0]!.a && k !== cars[0]!.b)!;
          expect(judgeBays(cars, change({ bay: far }), ask)).toBe("bay");
          expect(judgeBays(cars, change({ more: !right[0]!.more }), ask)).toBe("tag");
          expect(judgeBays(cars, change({ value: right[0]!.value! + 2 }), ask)).toBe(ask === "missing" ? "missing" : "total");
          if (ask === "steps") expect(judgeBays(cars, change({ double: right[0]!.double! + 2 }), ask)).toBe("double");
        }
        expect(activity.validateAnswer(q, "right").correct).toBe(true);
        for (const slip of ["bay", "tag"]) expect(activity.validateAnswer(q, slip).correct).toBe(false);
      }
    }
  });

  it("gets harder: give the total, then both totals, then find a hidden number", () => {
    const asked = [1, 2, 3].map((tier) => (activity.generateQuestion(tier, 7)["payload"] as { ask: BayAsk }).ask);
    expect(asked).toEqual(["total", "steps", "missing"]);
  });

  it("speaks English and French with no missing words", () => {
    for (const tier of [1, 2, 3]) {
      for (const lang of ["en", "fr"] as const) {
        const shown = JSON.stringify(activity.toPresentation!(activity.generateQuestion(tier, 3), lang).presentation);
        expect(shown).not.toMatch(/undefined|§/);
      }
    }
  });
});
