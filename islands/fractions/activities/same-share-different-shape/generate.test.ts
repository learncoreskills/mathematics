import { runConformance } from "@learncoreskills/activity-kit";
import { describe, expect, it } from "vitest";

import activity from "./index";

type Cakes = [number, number][][][];

const area = (poly: [number, number][]): number =>
  Math.abs(poly.reduce((sum, [x, y], i) => sum + x * poly[(i + 1) % poly.length]![1] - y * poly[(i + 1) % poly.length]![0], 0)) / 2;

/** Which box a cake belongs in, measured from its drawing. */
function boxOf(cake: Cakes[number]): string {
  const sizes = cake.map(area);
  expect(sizes.reduce((a, b) => a + b, 0)).toBe(120 * 120);
  if (Math.max(...sizes) === Math.min(...sizes)) return ["", "", "h", "t", "q"][sizes.length]!;
  // An unequal cut must be plain to see.
  expect(Math.max(...sizes) / Math.min(...sizes)).toBeGreaterThanOrEqual(1.8);
  return "n";
}

describe("same-share-different-shape", () => {
  it("passes conformance", () => {
    expect(runConformance(activity, { folderName: "same-share-different-shape" }).failures).toEqual([]);
  });

  it("asks for the box that matches each cake's shares", () => {
    for (const tier of [1, 2, 3]) {
      const thirds = new Set<string>();
      const counts = new Set<string>();
      const seen = [0, 1, 2, 3].map(() => new Set<string>());
      for (let seed = 1; seed <= 200; seed++) {
        const q = activity.generateQuestion(tier, seed);
        const { cakes, bins, grid } = q["payload"] as { cakes: Cakes; bins: string[]; grid: boolean };
        const answer = cakes.map(boxOf).join("");
        expect(cakes).toHaveLength(4);
        expect(q.correctId).toBe(answer);
        expect(activity.validateAnswer(q, answer).correct).toBe(true);
        expect(new Set(cakes.map((c) => JSON.stringify(c))).size).toBe(4);
        expect(bins).toHaveLength(tier === 1 ? 3 : 4);
        expect(grid).toBe(tier > 1);
        // Equal shares either match in shape, or can be counted on the grid of 20 x 20 squares.
        const sides = (poly: [number, number][]): string =>
          poly.map(([x, y], i) => Math.hypot(x - poly[(i + 1) % poly.length]![0], y - poly[(i + 1) % poly.length]![1]).toFixed(1)).sort().join();
        cakes.forEach((c, i) => {
          const matching = new Set(c.map(sides)).size === 1;
          if (answer[i] !== "n" && !matching) {
            expect(grid).toBe(true);
            expect(c.flat(2).every((v) => v % 20 === 0)).toBe(true);
          }
          if (answer[i] === "t") thirds.add(!matching ? "mixed" : c[0]!.some(([, y]) => y === 40 || y === 80) ? "flat" : "upright");
        });
        [...answer].forEach((letter, i) => seen[i]!.add(letter));
        for (const bin of bins) counts.add(`${bin}${[...answer].filter((letter) => letter === bin).length}`);
        // Two different cakes share a name.
        const named = [...answer].filter((letter) => letter !== "n");
        expect(new Set(named).size).toBeLessThan(named.length);
        // Tier 3: at least one equal cake has slanted or bent cuts, or shares of different shapes.
        if (tier === 3) {
          const plain = (poly: [number, number][]): boolean =>
            poly.length === 4 && poly.every(([x, y], i) => x === poly[(i + 1) % 4]![0] || y === poly[(i + 1) % 4]![1]);
          expect(cakes.some((c, i) => answer[i] !== "n" && (!c.every(plain) || new Set(c.map(sides)).size > 1))).toBe(true);
        }
      }
      // No fixed pattern: every box turns up in every place, and no box has a fixed number of cakes.
      for (const at of seen) expect([...at].sort().join("")).toBe(tier === 1 ? "hqt" : "hnqt");
      for (const bin of tier === 1 ? ["h", "t", "q"] : ["h", "t", "q", "n"]) for (const n of [0, 1, 2]) expect(counts).toContain(`${bin}${n}`);
      expect([...thirds].sort()).toEqual(tier === 1 ? ["flat", "upright"] : ["flat", "mixed", "upright"]);
    }
  });
});
