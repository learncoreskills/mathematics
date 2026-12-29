import { runConformance } from "@learncoreskills/activity-kit";
import { describe, expect, it } from "vitest";

import { judgeRally, rallyPairs, type Pair } from "../../../../shared/world-games/tenrally";
import activity from "./index";

describe("make-ten-card-race", () => {
  it("passes conformance", () => {
    expect(runConformance(activity, { folderName: "make-ten-card-race" }).failures).toEqual([]);
  });

  it("asks only sums that cross ten, harder at each tier", () => {
    for (const tier of [1, 2, 3]) {
      const starts = new Set<number>();
      for (let seed = 1; seed <= 60; seed++) {
        const q = activity.generateQuestion(tier, seed);
        const { cards, choose, frames } = q["payload"] as { cards: Pair; choose: boolean; frames: boolean };
        const [a, b] = cards;
        expect(a).toBeLessThanOrEqual(9);
        expect(b).toBeLessThanOrEqual(9);
        expect(a + b).toBeGreaterThan(10);
        expect(a + b).toBeLessThanOrEqual(18);
        expect(choose).toBe(tier === 3);
        expect(frames).toBe(tier === 1);
        if (tier === 3) expect(a).toBeLessThan(b);
        starts.add(10 - a);
        expect(activity.validateAnswer(q, "right").correct).toBe(true);
        for (const slip of ["not-ten", "whole-card", "rest", "total"]) expect(activity.validateAnswer(q, slip).correct).toBe(false);
      }
      expect(starts.size).toBeGreaterThan(1);
    }
    const keys = [1, 2, 3].flatMap((tier) => rallyPairs(tier).map(String));
    expect(new Set(keys).size).toBe(keys.length);
  });

  it("draws every sum of a tier and varies from one seed to the next", () => {
    for (const tier of [1, 2, 3]) {
      const sums = Array.from({ length: 300 }, (_, i) => String((activity.generateQuestion(tier, i + 1)["payload"] as { cards: Pair }).cards));
      expect(new Set(sums).size).toBe(rallyPairs(tier).length);
      expect(sums[1]).not.toBe(sums[0]);
      const repeats = sums.filter((sum, i) => i > 0 && sum === sums[i - 1]).length;
      expect(repeats).toBeLessThan(sums.length / 4);
      for (const [a, b] of rallyPairs(tier)) expect(a).not.toBe(b);
    }
  });

  it("accepts only the make-ten route, from either card", () => {
    for (const tier of [1, 2, 3]) {
      for (const cards of rallyPairs(tier)) {
        for (const start of cards) {
          const other = start === cards[0] ? cards[1] : cards[0];
          const partner = 10 - start;
          const rest = other - partner;
          expect(rest).toBeGreaterThan(0);
          expect(judgeRally(cards, start, partner, rest, cards[0] + cards[1])).toBe("right");
          expect(judgeRally(cards, start, partner + 1, rest, cards[0] + cards[1])).toBe("not-ten");
          expect(judgeRally(cards, start, partner, other, cards[0] + cards[1])).toBe("whole-card");
          // One less, not one more: with a 9, one more than the part left over is the whole card.
          expect(judgeRally(cards, start, partner, rest - 1, cards[0] + cards[1])).toBe("rest");
          expect(judgeRally(cards, start, partner, rest, cards[0] + cards[1] + 1)).toBe("total");
        }
      }
    }
  });

  it("speaks English and French", () => {
    for (const tier of [1, 2, 3]) {
      const q = activity.generateQuestion(tier, 7);
      for (const lang of ["en", "fr"] as const) {
        const shown = JSON.stringify(activity.toPresentation!(q, lang).presentation);
        expect(shown).not.toMatch(/undefined|§/);
      }
    }
  });
});
