import { runConformance } from "@learncoreskills/activity-kit";
import { describe, expect, it } from "vitest";

import { cutAnswer, maxLines, noCutTwiceRunning, shareSizes, type LineCutterPayload } from "../../../../shared/fractopia-games/lineCutter.js";
import activity from "./index";

/** Every set of line positions that fits on the food. */
function lineSets(p: LineCutterPayload): number[][] {
  const places = Array.from({ length: p.heights.length }, (_, i) => i).slice(p.food === "pizza" ? 0 : 1);
  const from = (start: number, room: number): number[][] => [[], ...(room === 0 ? [] : places.slice(start).flatMap((at, i) => from(start + i + 1, room - 1).map((rest) => [at, ...rest])))];
  return from(0, maxLines(p.food));
}

const roll = (tier: number, seed: number) => {
  const q = activity.generateQuestion(tier, seed);
  return { q, p: q["payload"] as LineCutterPayload };
};

describe("shape-splitter", () => {
  it("passes conformance", () => {
    expect(runConformance(activity, { folderName: "shape-splitter" }).failures).toEqual([]);
  });

  it("can always be cut into the asked number of equal shares, and only that is right", () => {
    for (const tier of [1, 2, 3]) {
      for (let seed = 1; seed <= 20; seed++) {
        const { q, p } = roll(tier, seed);
        const total = p.heights.reduce((a, b) => a + b, 0);
        let solved = 0;
        for (const lines of lineSets(p)) {
          const sizes = shareSizes(p.food, p.heights, lines);
          const equal = sizes.length === p.shares && sizes.every((s) => s * p.shares === total);
          expect(activity.validateAnswer(q, cutAnswer(sizes)).correct, `${tier}/${seed} ${lines.join(" ")}`).toBe(equal);
          if (equal) solved++;
        }
        expect(solved, `${tier}/${seed}`).toBeGreaterThan(0);
      }
    }
  });

  it("gets harder: squares, then no marks, then shares that differ in width", () => {
    const seen = new Set<string>();
    for (let seed = 1; seed <= 80; seed++) {
      for (const tier of [1, 2, 3]) {
        const { q, p } = roll(tier, seed);
        seen.add(`${tier} ${p.mode} ${p.food} ${p.shares}`);
        if (tier !== 3) continue;
        expect(p.heights.length).toBeLessThanOrEqual(12);
        const width = p.heights.length / p.shares;
        if (Number.isInteger(width)) {
          const lines = Array.from({ length: p.shares - 1 }, (_, i) => (i + 1) * width);
          expect(activity.validateAnswer(q, cutAnswer(shareSizes(p.food, p.heights, lines))).correct, `seed ${seed}`).toBe(false);
        }
      }
    }
    expect([...seen].sort()).toEqual(
      [
        "1 squares sandwich 2",
        "2 plain pizza 3",
        "2 plain pizza 4",
        "2 plain sandwich 2",
        "2 plain sandwich 3",
        "2 plain sandwich 4",
        "3 steps sandwich 2",
        "3 steps sandwich 3",
        "3 steps sandwich 4",
      ].sort(),
    );
  });

  it("varies the lengths of unmarked food, and each divides exactly", () => {
    const lengths = new Set<string>();
    for (let seed = 1; seed <= 200; seed++) {
      const { p } = roll(2, seed);
      expect(p.heights.length % p.shares, `seed ${seed}`).toBe(0);
      lengths.add(`${p.shares}:${p.heights.length}`);
    }
    expect([...lengths].sort()).toEqual(["2:10", "2:12", "2:8", "3:12", "3:9", "4:12", "4:8"]);
  });

  it("does not ask the same cut twice running", () => {
    const key = noCutTwiceRunning();
    const first = roll(2, 1);
    const other = Array.from({ length: 80 }, (_, i) => roll(2, i + 2)).find(({ p }) => p.food !== first.p.food || p.shares !== first.p.shares)!;
    const start = key(first.q);
    expect(key({ ...first.q, id: "again" })).toBe(start);
    expect(key({ ...other.q, id: "next" })).toBe("next");
  });

  it("parts a pizza only with two lines or more", () => {
    const pizza = Array<number>(12).fill(1);
    expect(shareSizes("pizza", pizza, [3])).toEqual([12]);
    expect(shareSizes("pizza", pizza, [9, 3])).toEqual([6, 6]);
    expect(shareSizes("pizza", pizza, [1, 5, 9])).toEqual([4, 4, 4]);
  });
});
