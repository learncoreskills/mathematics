import { runConformance } from "@learncoreskills/activity-kit";
import { describe, expect, it } from "vitest";

import { allWays, judgeSplit, repeatedPair, type SplitLine } from "../../../../shared/world-games/splitstick.js";
import activity from "./index";

interface Round {
  whole: number;
  want: number;
  hidden: boolean;
  start: number;
}

const roll = (tier: number, seed: number, lang: "en" | "fr" = "en") => {
  const q = activity.generateQuestion(tier, seed);
  const shown = activity.toPresentation!(q, lang);
  return { q, shown, round: shown.presentation.scene as unknown as Round };
};

/** A correct line for the stick after `at` pebbles. */
const line = ({ whole, hidden }: Round, at: number): SplitLine => ({ at, otter: hidden ? null : at, beaver: whole - at });

describe("decompose-to-ten", () => {
  it("passes conformance", () => {
    expect(runConformance(activity, { folderName: "decompose-to-ten" }).failures).toEqual([]);
  });

  it("asks for different ways to split a whole of at most 10", () => {
    const ranges = [
      [4, 6],
      [6, 8],
      [8, 10],
    ] as const;
    for (const [i, [lo, hi]] of ranges.entries()) {
      const wholes = new Set<number>();
      for (let seed = 1; seed <= 200; seed++) {
        const { q, round } = roll(i + 1, seed);
        wholes.add(round.whole);
        expect(round.hidden).toBe(i > 0);
        expect(round.want).toBeGreaterThanOrEqual(2);
        expect(round.want).toBeLessThanOrEqual(allWays(round.whole));
        if (i === 2) expect(round.want).toBe(allWays(round.whole));
        expect(round.start).toBeGreaterThanOrEqual(1);
        expect(round.start).toBeLessThan(round.whole);
        const lines = Array.from({ length: round.want }, (_, k) => line(round, k + 1));
        expect(judgeSplit(round.whole, round.want, round.hidden, lines)).toBe("right");
        expect(activity.validateAnswer(q, "right").correct).toBe(true);
        expect(activity.validateAnswer(q, "empty").correct).toBe(false);
      }
      expect([...wholes].sort((a, b) => a - b)).toEqual([lo, lo + 1, hi]);
    }
  });

  it("names each slip", () => {
    const round: Round = { whole: 5, want: 2, hidden: false, start: 1 };
    const judge = (lines: SplitLine[], hidden = false) => judgeSplit(5, 2, hidden, lines);
    expect(judge([])).toBe("empty");
    expect(judge([{ at: 2, otter: 2, beaver: 2 }])).toBe("count");
    expect(judge([{ at: 2, otter: 3, beaver: 3 }])).toBe("count");
    expect(judge([{ at: 2, otter: null, beaver: 2 }], true)).toBe("hidden");
    // 2 and 3 is the same way as 3 and 2
    expect(judge([line(round, 2), line(round, 3)])).toBe("same");
    expect(judge([line(round, 2)])).toBe("few");
    expect(judge([line(round, 2), line(round, 4)])).toBe("right");
    expect(judgeSplit(10, 5, true, [{ at: 1, otter: null, beaver: 9 }])).toBe("missing");
  });

  it("gives the swapped-parts example only for a pair the child has just repeated", () => {
    const round: Round = { whole: 10, want: 5, hidden: true, start: 1 };
    expect(repeatedPair(10, [])).toBeNull();
    expect(repeatedPair(10, [line(round, 3)])).toBeNull();
    expect(repeatedPair(10, [line(round, 7), line(round, 3)])).toEqual([3, 7]);
    expect(repeatedPair(10, [line(round, 3), line(round, 7), line(round, 2)])).toBeNull();
    // a wrong hidden number is not answered for the child
    expect(repeatedPair(10, [line(round, 3), { at: 3, otter: null, beaver: 6 }])).toBeNull();
  });

  it("speaks English and French with no missing words", () => {
    for (const tier of [1, 2, 3]) {
      for (let seed = 1; seed <= 20; seed++) {
        const shown = JSON.stringify([roll(tier, seed, "en").shown.presentation, roll(tier, seed, "fr").shown.presentation]);
        expect(shown).not.toMatch(/undefined|NaN|\bnull\b|§|q\.splitstick|"splitstick\.|\{[nw]\}/);
      }
    }
  });
});
