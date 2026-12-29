import { runConformance } from "@learncoreskills/activity-kit";
import { describe, expect, it } from "vitest";

import activity from "./index";

describe("count-the-groups", () => {
  it("passes conformance", () => {
    expect(runConformance(activity, { folderName: "count-the-groups" }).failures).toEqual([]);
  });

  it("accepts its own correct answer and refuses a wrong one", () => {
    for (const tier of activity.manifest.tiers as number[]) {
      for (let seed = 1; seed <= 12; seed++) {
        const q = activity.generateQuestion(tier, seed);
        const { correctAnswer } = activity.toPresentation!(q, "en");
        expect(activity.validateAnswer(q, correctAnswer).correct).toBe(true);
        expect(activity.validateAnswer(q, "not-an-answer").correct).toBe(false);
      }
    }
  });

  it("asks for each pen's true count, in size order, from a mixed-up start", () => {
    for (const tier of [1, 2, 3]) {
      for (let seed = 1; seed <= 100; seed++) {
        const q = activity.generateQuestion(tier, seed);
        const { pens, tiles, dir } = q["payload"] as { pens: { id: string; cells: number[]; size: number }[]; tiles: number[]; dir: string };
        const line = q.correctId!.split(",").map((p) => p.split("=") as [string, string]);
        expect(line.map(([id]) => id).sort()).toEqual(pens.map((p) => p.id).sort());
        for (const [id, n] of line) {
          const cells = pens.find((p) => p.id === id)!.cells;
          expect(new Set(cells).size).toBe(Number(n));
          expect(tiles).toContain(Number(n));
        }
        const sizes = line.map(([, n]) => Number(n));
        expect(new Set(sizes).size).toBe(pens.length);
        expect(sizes).toEqual([...sizes].sort((a, b) => (dir === "up" ? a - b : b - a)));
        expect(Math.max(...sizes)).toBeLessThanOrEqual(tier === 1 ? 5 : 10);
        expect(pens.map((p) => p.id)).not.toEqual(line.map(([id]) => id));
        // Tier 3: the biggest animals are in the pen with the fewest, so looks mislead.
        if (tier === 3) {
          const biggest = [...pens].sort((a, b) => b.size - a.size)[0]!;
          expect(biggest.cells.length).toBe(Math.min(...sizes));
        }
      }
    }
  });

  it("speaks English and French and rolls new numbers for new seeds", () => {
    const shown = new Set<string>();
    for (let seed = 1; seed <= 30; seed++) {
      const q = activity.generateQuestion(1, seed);
      const { presentation } = activity.toPresentation!(q, "en");
      shown.add(JSON.stringify(presentation));
      const fr = activity.toPresentation!(q, "fr").presentation;
      expect(JSON.stringify(fr)).not.toContain("undefined");
    }
    expect(shown.size).toBeGreaterThan(1);
  });
});
