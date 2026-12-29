import { runConformance } from "@learncoreskills/activity-kit";
import { describe, expect, it } from "vitest";

import { crownOwner, judgeCrowns, type CrownGoal, type CrownPair } from "../../../../shared/world-games/crownfix.js";
import activity from "./index";

type Scene = { pairs: CrownPair[]; goal: CrownGoal; path: boolean };

const roll = (tier: number, seed: number, lang: "en" | "fr" = "en") => {
  const q = activity.generateQuestion(tier, seed);
  const shown = activity.toPresentation!(q, lang);
  return { q, shown, scene: shown.presentation.scene as unknown as Scene };
};

const SHAPE: Record<number, { pairs: number; min: number; max: number }> = {
  1: { pairs: 3, min: 3, max: 10 },
  2: { pairs: 4, min: 1, max: 3 },
  3: { pairs: 4, min: 1, max: 2 },
};

describe("number-showdown", () => {
  it("passes conformance", () => {
    expect(runConformance(activity, { folderName: "number-showdown" }).failures).toEqual([]);
  });

  it("muddles crowns over numerals to 10 so that only comparing fixes them", () => {
    for (const tier of [1, 2, 3] as const) {
      const shape = SHAPE[tier]!;
      const goals = new Set<CrownGoal>();
      const numbers = new Set<number>();
      let twins = 0;
      for (let seed = 1; seed <= 300; seed++) {
        const { q, scene } = roll(tier, seed);
        const { pairs, goal } = scene;
        expect(pairs).toHaveLength(shape.pairs);
        expect(scene.path).toBe(tier === 1);
        for (const { a, b } of pairs) {
          numbers.add(a).add(b);
          expect(Math.min(a, b)).toBeGreaterThanOrEqual(0);
          expect(Math.max(a, b)).toBeLessThanOrEqual(10);
          if (a === b) twins++;
          else {
            expect(Math.abs(a - b)).toBeGreaterThanOrEqual(shape.min);
            expect(Math.abs(a - b)).toBeLessThanOrEqual(shape.max);
            const winner = goal === "big" ? Math.max(a, b) : Math.min(a, b);
            expect({ a, b }[crownOwner({ a, b }, goal) as "a" | "b"]).toBe(winner);
          }
        }
        const shown = pairs.map((p) => p.crown);
        const fixed = pairs.map((p) => crownOwner(p, goal));
        expect(judgeCrowns(pairs, fixed, goal)).toBe("right");
        // doing nothing, flipping every crown, taking all off, or always crowning one side all fail
        expect(judgeCrowns(pairs, shown, goal)).not.toBe("right");
        expect(judgeCrowns(pairs, shown.map((c) => (c === "a" ? "b" : c === "b" ? "a" : "none")), goal)).not.toBe("right");
        expect(judgeCrowns(pairs, pairs.map(() => "none" as const), goal)).not.toBe("right");
        expect(pairs.some((p, i) => p.crown !== "none" && p.crown === fixed[i])).toBe(true);
        expect(pairs.filter((p, i) => p.crown === "none" && fixed[i] !== "none")).toHaveLength(tier === 3 ? 1 : 0);
        expect(activity.validateAnswer(q, "right").correct).toBe(true);
        expect(activity.validateAnswer(q, "wrongway").correct).toBe(false);
        goals.add(goal);
      }
      expect(goals.size).toBe(2);
      expect(numbers.size).toBe(11);
      if (tier === 1) expect(twins).toBe(0);
      else expect(twins).toBeGreaterThan(60);
    }
  });

  it("names each kind of slip", () => {
    const pairs = [
      { a: 2, b: 7 },
      { a: 4, b: 4 },
    ];
    expect(judgeCrowns(pairs, ["a", "none"], "big")).toBe("wrongway");
    expect(judgeCrowns(pairs, ["b", "a"], "big")).toBe("twins");
    expect(judgeCrowns(pairs, ["none", "none"], "big")).toBe("bare");
    expect(judgeCrowns(pairs, ["a", "none"], "small")).toBe("right");
  });

  it("speaks English and French with no missing words", () => {
    for (const tier of [1, 2, 3]) {
      for (let seed = 1; seed <= 20; seed++) {
        const shown = JSON.stringify([roll(tier, seed, "en").shown.presentation, roll(tier, seed, "fr").shown.presentation]);
        expect(shown).not.toMatch(/undefined|NaN|§|q\.crownfix|"crownfix\./);
      }
    }
  });
});
