import { runConformance } from "@learncoreskills/activity-kit";
import { describe, expect, it } from "vitest";

import { cubeSlip } from "../../../../shared/world-games/cubebalance";
import activity from "./index";

type Question = ReturnType<typeof activity.generateQuestion>;
const read = (q: Question) => q["payload"] as { thing: { id: string; size: string }; weight: number; beside: number; start: number };
const answer = (pan: number, said: number) => `p${String(pan)}s${String(said)}`;

describe("cubes-to-balance", () => {
  it("passes conformance", () => {
    expect(runConformance(activity, { folderName: "cubes-to-balance" }).failures).toEqual([]);
  });

  it("accepts only a level balance with the object's own mass in cubes", () => {
    for (const tier of [1, 2, 3]) {
      for (let seed = 1; seed <= 60; seed++) {
        const q = activity.generateQuestion(tier, seed);
        const { weight, beside } = read(q);
        const right: string[] = [];
        for (let pan = 0; pan <= 10; pan++) {
          for (let said = 1; said <= 9; said++) {
            if (activity.validateAnswer(q, answer(pan, said)).correct) right.push(answer(pan, said));
          }
        }
        expect(right).toEqual([answer(weight + beside, weight)]);
        expect(q.correctId).toBe(right[0]);
        expect(weight + beside).toBeLessThanOrEqual(9);
      }
    }
  });

  it("gets harder by tier", () => {
    for (let seed = 1; seed <= 60; seed++) {
      const one = read(activity.generateQuestion(1, seed));
      expect([one.start, one.beside]).toEqual([0, 0]);
      expect(one.weight).toBeGreaterThanOrEqual(2);
      expect(one.weight).toBeLessThanOrEqual(5);

      const two = read(activity.generateQuestion(2, seed));
      expect(two.beside).toBe(0);
      expect(two.start).toBeGreaterThan(0);
      expect(two.start).not.toBe(two.weight);
      expect(two.start).toBeLessThanOrEqual(10);
      expect(two.thing.size).toBe(two.weight <= 4 ? "big" : "small");

      const three = read(activity.generateQuestion(3, seed));
      expect(three.beside).toBeGreaterThan(0);
      expect(three.start).toBe(0);
    }
  });

  it("starts tier 2 both too heavy and too light", () => {
    const seen = new Set<boolean>();
    for (let seed = 1; seed <= 60; seed++) {
      const { start, weight } = read(activity.generateQuestion(2, seed));
      seen.add(start > weight);
    }
    expect(seen.size).toBe(2);
  });

  it("names each slip", () => {
    expect(cubeSlip(3, 3, 4, 0)).toBe("light");
    expect(cubeSlip(5, 4, 4, 0)).toBe("heavy");
    expect(cubeSlip(4, 3, 4, 0)).toBe("count");
    expect(cubeSlip(6, 6, 4, 2)).toBe("side");
    expect(cubeSlip(6, 4, 4, 2)).toBeNull();
  });

  it("speaks English and French", () => {
    for (const tier of [1, 2, 3]) {
      for (let seed = 1; seed <= 10; seed++) {
        const q = activity.generateQuestion(tier, seed);
        for (const lang of ["en", "fr"] as const) {
          const shown = JSON.stringify(activity.toPresentation!(q, lang).presentation);
          expect(shown).not.toContain("undefined");
          expect(shown).not.toContain("§");
          expect(shown).not.toContain("{thing}");
        }
      }
    }
  });
});
