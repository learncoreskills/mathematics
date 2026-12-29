import { runConformance } from "@learncoreskills/activity-kit";
import { describe, expect, it } from "vitest";

import { handWays, judgeHands } from "../../../../shared/world-games/twohands.js";
import activity from "./index";

interface Round {
  whole: number;
  want: number;
  ordered: boolean;
  every: boolean;
  look: string;
}

const roll = (tier: number, seed: number, lang: "en" | "fr" = "en") => {
  const q = activity.generateQuestion(tier, seed);
  const shown = activity.toPresentation!(q, lang);
  return { q, shown, round: shown.presentation.scene as unknown as Round };
};

describe("preschool-two-hands", () => {
  it("passes conformance", () => {
    expect(runConformance(activity, { folderName: "preschool-two-hands" }).failures).toEqual([]);
  });

  it("asks for numbers that two hands can make, in more than one way", () => {
    const tiers = [
      { wholes: [3, 4, 5], look: "counted" },
      { wholes: [5, 6, 7], look: "fingers" },
      { wholes: [6, 7, 8, 9], look: "mittens" },
    ];
    for (const [i, expected] of tiers.entries()) {
      const wholes = new Set<number>();
      for (let seed = 1; seed <= 300; seed++) {
        const { q, round } = roll(i + 1, seed);
        const { whole, want, ordered, every, look } = round;
        wholes.add(whole);
        expect(look).toBe(expected.look);
        const ways = handWays(whole, ordered);
        expect(want).toBeGreaterThanOrEqual(2);
        expect(want).toBe(i === 0 ? 2 : ways.length);
        expect(ways.every(([l, r]) => l + r === whole && l <= 5 && r <= 5)).toBe(true);
        expect(judgeHands(whole, want, ordered, every, ways.slice(0, want))).toBe("right");
        expect(activity.validateAnswer(q, "right").correct).toBe(true);
        expect(activity.validateAnswer(q, "empty").correct).toBe(false);
      }
      expect([...wholes].sort((a, b) => a - b)).toEqual(expected.wholes);
    }
  });

  it("finds every way, and names each slip", () => {
    expect(handWays(5, false)).toEqual([[0, 5], [1, 4], [2, 3]]);
    expect(handWays(7, true)).toEqual([[2, 5], [3, 4], [4, 3], [5, 2]]);
    expect(judgeHands(5, 2, false, false, [])).toBe("empty");
    expect(judgeHands(5, 2, false, false, [[2, 2]])).toBe("total");
    expect(judgeHands(5, 2, false, false, [[2, 3], [3, 2]])).toBe("same");
    expect(judgeHands(5, 2, false, false, [[2, 3]])).toBe("few");
    expect(judgeHands(5, 2, false, false, [[2, 3], [4, 1]])).toBe("right");
    expect(judgeHands(6, 3, false, true, [[3, 3], [5, 1]])).toBe("missing");
    expect(judgeHands(9, 2, true, true, [[4, 5], [5, 4]])).toBe("right");
    expect(judgeHands(9, 2, true, true, [[4, 5], [4, 5]])).toBe("same");
  });

  it("speaks English and French with no missing words", () => {
    for (const tier of [1, 2, 3]) {
      for (let seed = 1; seed <= 20; seed++) {
        const shown = JSON.stringify([roll(tier, seed, "en").shown.presentation, roll(tier, seed, "fr").shown.presentation]);
        expect(shown).not.toMatch(/undefined|NaN|\bnull\b|§|q\.twohands|"twohands\.|\{n\}/);
      }
    }
  });
});
