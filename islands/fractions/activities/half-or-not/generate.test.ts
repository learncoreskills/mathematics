import { runConformance } from "@learncoreskills/activity-kit";
import { describe, expect, it } from "vitest";

import { area, type Biscuit } from "../../../../shared/fractopia-games/halfBaskets.js";
import activity from "./index";

/** The maths, read back from the drawing: two parts of the same size. */
function isHalf({ pieces }: Biscuit): boolean {
  if (pieces.length !== 2) return false;
  const [a, b] = pieces.map(area) as [number, number];
  return Math.abs(a - b) / (a + b) < 0.005;
}

describe("half-or-not", () => {
  it("passes conformance", () => {
    expect(runConformance(activity, { folderName: "half-or-not" }).failures).toEqual([]);
  });

  it("marks a biscuit as a half exactly when it is drawn in two equal parts", () => {
    for (const tier of [1, 2, 3]) {
      const count = tier + 3;
      const yes = Array.from({ length: count }, () => 0);
      const totals = new Set<number>();
      // Collected and asserted once: an `expect` per vertex is slow enough to time out a full run.
      const bad: string[] = [];
      for (let seed = 1; seed <= 300; seed++) {
        const q = activity.generateQuestion(tier, seed);
        const { items } = q["payload"] as { items: Biscuit[] };
        const answer = items.map((item) => (isHalf(item) ? "y" : "n")).join("");
        expect(q.correctId).toBe(answer);
        expect(items).toHaveLength(count);
        expect(new Set(items.map((item) => JSON.stringify(item.pieces))).size).toBe(count);
        // Two parts alone never settles it: each round has an unfair two-part cut.
        expect(items.some((item) => item.pieces.length === 2 && !isHalf(item))).toBe(true);
        for (const { pieces, shaded } of items) {
          expect(shaded).toBeLessThan(pieces.length);
          const sizes = pieces.map(area);
          const total = sizes.reduce((s, x) => s + x, 0);
          for (const size of sizes) {
            // More than two parts are equal ones; an unfair cut is unfair enough to see.
            const off = Math.abs(size / total - 0.5);
            if (pieces.length > 2) {
              if (!(Math.abs(size / total - 1 / pieces.length) < 0.005)) bad.push(`seed ${seed}: unequal part ${size / total}`);
            } else if (off > 0.005 && !(off > 0.1)) bad.push(`seed ${seed}: cut too nearly fair ${size / total}`);
          }
          for (const [x, y] of pieces.flat()) {
            if (!(Math.min(x, y) >= -12 && Math.max(x, y) <= 112)) bad.push(`seed ${seed}: point out of the box ${x},${y}`);
          }
        }
        [...answer].forEach((c, i) => (yes[i]! += c === "y" ? 1 : 0));
        totals.add([...answer].filter((c) => c === "y").length);
      }
      expect(bad, `tier ${tier}`).toEqual([]);
      // No place on the belt and no fixed number of halves gives the answer away.
      for (const n of yes) {
        expect(n).toBeGreaterThan(90);
        expect(n).toBeLessThan(210);
      }
      expect(totals.size).toBe(count - 1);
    }
  });

  it("explains every wrong way of filling the baskets", () => {
    for (const tier of [1, 2, 3]) {
      const q = activity.generateQuestion(tier, 5);
      const tags = q["misconception"] as Record<string, string>;
      expect(Object.keys(tags)).toHaveLength(2 ** (tier + 3) - 1);
      expect(tags[q.correctId!]).toBeUndefined();
      expect(activity.validateAnswer(q, q.correctId!).correct).toBe(true);
    }
  });
});
