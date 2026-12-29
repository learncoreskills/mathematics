import { runConformance } from "@learncoreskills/activity-kit";
import { describe, expect, it } from "vitest";

import { judgeBackHop, tenBelow } from "../../../../shared/world-games/backhop";
import activity from "./index";

describe("back-over-ten-hop", () => {
  it("passes conformance", () => {
    expect(runConformance(activity, { folderName: "back-over-ten-hop" }).failures).toEqual([]);
  });

  it("always subtracts a one-digit number across a ten, and only the two-hop route is right", () => {
    for (const tier of [1, 2, 3]) {
      for (let seed = 1; seed <= 200; seed++) {
        const q = activity.generateQuestion(tier, seed);
        const { a, b, findTen } = q["payload"] as { a: number; b: number; findTen: boolean };
        const ten = tenBelow(a);
        const gap = a - ten;
        expect(findTen).toBe(tier === 3);
        expect(a).toBeGreaterThan(20);
        expect(a).toBeLessThan(100);
        expect(b).toBeLessThanOrEqual(9);
        expect(a - b).toBeLessThan(ten); // the hop back really crosses the ten
        const good = { ten, first: gap, second: b - gap, end: a - b };
        expect(judgeBackHop({ a, b, findTen }, good)).toBe("right");
        expect(judgeBackHop({ a, b, findTen }, { ...good, first: b })).toBe("whole");
        expect(judgeBackHop({ a, b, findTen }, { ...good, second: b })).toBe("again");
        expect(judgeBackHop({ a, b, findTen }, { ...good, end: ten + (b - gap) })).toBe("digits");
        expect(judgeBackHop({ a, b, findTen }, { ...good, end: a - b - 10 })).toBe("tenoff");
        expect(activity.validateAnswer(q, "right").correct).toBe(true);
        expect(activity.validateAnswer(q, "land").correct).toBe(false);
      }
    }
  });

  it("speaks English and French and rolls many different sums", () => {
    for (const tier of [1, 2, 3]) {
      const shown = new Set<string>();
      for (let seed = 1; seed <= 40; seed++) {
        const q = activity.generateQuestion(tier, seed);
        const { presentation } = activity.toPresentation!(q, "en");
        if (presentation.kind === "choice") shown.add(presentation.prompt);
        expect(JSON.stringify(activity.toPresentation!(q, "fr").presentation)).not.toMatch(/undefined|§/);
      }
      expect(shown.size).toBeGreaterThan(8);
    }
  });
});
