import { runConformance } from "@learncoreskills/activity-kit";
import { describe, expect, it } from "vitest";

import { judgeRafts, waysIn, type Raft } from "../../../../shared/world-games/turtleraft.js";
import activity from "./index";

interface Round {
  whole: number;
  want: number;
  every: boolean;
  look: string;
  cards: number[];
}

const roll = (tier: number, seed: number, lang: "en" | "fr" = "en") => {
  const q = activity.generateQuestion(tier, seed);
  const shown = activity.toPresentation!(q, lang);
  return { q, shown, round: shown.presentation.scene as unknown as Round };
};

describe("preschool-another-way", () => {
  it("passes conformance", () => {
    expect(runConformance(activity, { folderName: "preschool-another-way" }).failures).toEqual([]);
  });

  it("deals pads that make the whole in exactly the ways asked for", () => {
    const tiers = [
      { wholes: [4, 5, 6], wants: [2], pads: 6, look: "turtles" },
      { wholes: [6, 7, 8], wants: [3], pads: 9, look: "dots" },
      { wholes: [8, 9, 10], wants: [4, 5], pads: 12, look: "numbers" },
    ];
    for (const [i, expected] of tiers.entries()) {
      const wholes = new Set<number>();
      const wants = new Set<number>();
      for (let seed = 1; seed <= 300; seed++) {
        const { q, round } = roll(i + 1, seed);
        const { whole, want, every, cards, look } = round;
        wholes.add(whole);
        wants.add(want);
        expect(look).toBe(expected.look);
        expect(every).toBe(i === 2);
        expect(cards).toHaveLength(expected.pads);
        expect(cards.every((n) => n >= 1 && n < whole)).toBe(true);
        const ways = waysIn(whole, cards);
        expect(ways).toHaveLength(want);
        // the top tier leaves no way of making the number off the board
        if (i === 2) expect(ways).toEqual(Array.from({ length: Math.floor(whole / 2) }, (_, k) => k + 1));
        const rafts: Raft[] = ways.map((a) => [a, whole - a]);
        expect(judgeRafts(whole, want, every, rafts)).toBe("right");
        expect(activity.validateAnswer(q, "right").correct).toBe(true);
        expect(activity.validateAnswer(q, "empty").correct).toBe(false);
      }
      expect([...wholes].sort((a, b) => a - b)).toEqual(expected.wholes);
      expect([...wants].sort((a, b) => a - b)).toEqual(expected.wants);
    }
  });

  it("names each slip, and counts a turned-round pair as the same way", () => {
    expect(judgeRafts(5, 2, false, [])).toBe("empty");
    expect(judgeRafts(5, 2, false, [[2, 2]])).toBe("total");
    expect(judgeRafts(5, 2, false, [[2, 3], [3, 2]])).toBe("same");
    expect(judgeRafts(5, 2, false, [[2, 3]])).toBe("few");
    expect(judgeRafts(5, 2, false, [[2, 3], [4, 1]])).toBe("right");
    expect(judgeRafts(8, 3, true, [[4, 4], [1, 7]])).toBe("missing");
    expect(waysIn(6, [3, 1, 5, 2])).toEqual([1]);
  });

  it("speaks English and French with no missing words", () => {
    for (const tier of [1, 2, 3]) {
      for (let seed = 1; seed <= 20; seed++) {
        const shown = JSON.stringify([roll(tier, seed, "en").shown.presentation, roll(tier, seed, "fr").shown.presentation]);
        expect(shown).not.toMatch(/undefined|NaN|\bnull\b|§|q\.turtleraft|"turtleraft\.|\{[nw]\}/);
      }
    }
  });
});
