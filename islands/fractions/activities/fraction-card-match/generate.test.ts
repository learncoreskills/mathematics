import { runConformance } from "@learncoreskills/activity-kit";
import { describe, expect, it } from "vitest";

import { isUnit, judgePair, type FlipPairPayload } from "../../../../shared/fractopia-games/flipPair.js";
import activity from "./index";

describe("fraction-card-match", () => {
  it("passes conformance", () => {
    expect(runConformance(activity, { folderName: "fraction-card-match" }).failures).toEqual([]);
  });

  it("accepts its own correct answer", () => {
    for (const tier of activity.manifest.tiers as number[]) {
      const q = activity.generateQuestion(tier, 1);
      const { correctAnswer } = activity.toPresentation!(q, "en");
      expect(activity.validateAnswer(q, correctAnswer).correct).toBe(true);
    }
  });

  it("deals pictures that pair with every card and leave one unit fraction to write", () => {
    for (const tier of [1, 2, 3]) {
      const written = new Set<string>();
      for (let seed = 1; seed <= 200; seed++) {
        const q = activity.generateQuestion(tier, seed);
        const p = q["payload"] as unknown as FlipPairPayload;
        expect(p.words).toBe(tier === 3);
        expect(p.cards.length).toBe(tier === 1 ? 2 : 3);
        expect(p.pics.length).toBe(tier === 1 ? 3 : 5);

        // Pair each card with one of its pictures, whichever the child picks first.
        for (const takeLast of [false, true]) {
          const left = p.pics.filter(isUnit);
          expect(left.length).toBe(p.cards.length + 1);
          for (const d of p.cards) {
            const matches = left.filter((pic) => judgePair(pic, d, true) === "right");
            expect(matches.length).toBeGreaterThan(0);
            left.splice(left.indexOf(matches[takeLast ? matches.length - 1 : 0]!), 1);
          }
          expect(left.length).toBe(1);
          expect(q.correctId).toBe(`1/${left[0]!.parts}`);
        }
        written.add(q.correctId!);

        const traps = p.pics.filter((pic) => !isUnit(pic));
        expect(traps.length).toBe(tier === 1 ? 0 : 1);
        for (const trap of traps) {
          expect(trap.cuts !== undefined).toBe(tier === 3);
          for (const d of p.cards) expect(judgePair(trap, d, true)).not.toBe("right");
        }
      }
      expect([...written].sort()).toEqual(["1/2", "1/3", "1/4"]);
    }
  });

  it("names the slip behind every wrong call and written fraction", () => {
    const quarter = { shape: "circle", parts: 4, on: [1] } as const;
    const pic = { ...quarter, on: [...quarter.on] };
    expect(judgePair(pic, 4, true)).toBe("right");
    expect(judgePair(pic, 4, false)).toBe("bad-missed");
    expect(judgePair(pic, 3, true)).toBe("bad-parts");
    expect(judgePair(pic, 3, false)).toBe("right");
    expect(judgePair({ ...pic, on: [0, 1, 2] }, 4, true)).toBe("bad-count");
    expect(judgePair({ ...pic, cuts: [0.5, 0.7, 0.85] }, 4, true)).toBe("bad-unequal");
    const q = activity.generateQuestion(2, 3);
    const tags = q["misconception"] as Record<string, string>;
    for (const id of q["optionIds"] as string[]) expect(tags[id] === undefined).toBe(id === q.correctId);
  });
});
