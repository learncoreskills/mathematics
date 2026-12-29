import { runConformance } from "@learncoreskills/activity-kit";
import { describe, expect, it } from "vitest";

import { judgeCruise } from "../../../../shared/world-games/gridcruise.js";
import activity from "./index";

const ask = (tier: number, seed: number) => {
  const q = activity.generateQuestion(tier, seed);
  const p = q["payload"] as { start: number; rows: number; showRow: boolean; arrived: boolean };
  return { q, p, prompt: q["promptKey"] as string };
};

describe("syllabus-g1-adds-subtracts-ten-mentally", () => {
  it("passes conformance", () => {
    expect(runConformance(activity, { folderName: "syllabus-g1-adds-subtracts-ten-mentally" }).failures).toEqual([]);
  });

  it("asks for exactly 10 more or 10 less inside the chart, with both ways in every tier", () => {
    for (const tier of [1, 2, 3]) {
      const prompts = new Set<string>();
      let rowEnds = 0;
      for (let seed = 1; seed <= 200; seed++) {
        const { q, p, prompt } = ask(tier, seed);
        prompts.add(prompt);
        const more = prompt.endsWith("More");
        const home = tier === 3;
        expect(prompt).toBe(`${home ? "cruiseHome" : "cruise"}${more ? "More" : "Less"}`);
        // Sailing home undoes the trip in the words.
        expect(p.rows).toBe(more !== home ? 1 : -1);
        expect(p.arrived).toBe(home);
        expect(p.showRow).toBe(tier === 1);
        const target = p.start + 10 * p.rows;
        expect(p.start).toBeGreaterThanOrEqual(10);
        expect(p.start).toBeLessThanOrEqual(99);
        expect(target).toBeGreaterThanOrEqual(2);
        expect(target).toBeLessThanOrEqual(99);
        if (p.start % 10 === 0) rowEnds += 1;
        expect(judgeCruise(p.rows, target, { rows: p.rows, cols: 0, written: target })).toBe("right");
        expect(activity.validateAnswer(q, "right").correct).toBe(true);
      }
      expect(prompts.size).toBe(2);
      if (tier === 2) expect(rowEnds).toBeGreaterThan(20);
    }
  });

  it("names each slip and refuses it", () => {
    expect(judgeCruise(1, 44, { rows: -1, cols: 0, written: 24 })).toBe("way");
    expect(judgeCruise(1, 44, { rows: 0, cols: 1, written: 35 })).toBe("side");
    expect(judgeCruise(1, 44, { rows: 2, cols: 0, written: 54 })).toBe("rows");
    expect(judgeCruise(1, 44, { rows: 1, cols: 0, written: 45 })).toBe("name");
    const { q } = ask(1, 1);
    for (const slip of ["way", "side", "rows", "name"]) expect(activity.validateAnswer(q, slip).correct).toBe(false);
  });

  it("speaks French and rolls new numbers for new seeds", () => {
    const shown = new Set<string>();
    for (let seed = 1; seed <= 30; seed++) {
      const q = activity.generateQuestion(1, seed);
      shown.add(JSON.stringify(activity.toPresentation!(q, "en").presentation));
      expect(JSON.stringify(activity.toPresentation!(q, "fr").presentation)).not.toContain("undefined");
    }
    expect(shown.size).toBeGreaterThan(1);
  });
});
