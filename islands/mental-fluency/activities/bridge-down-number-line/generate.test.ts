import { runConformance } from "@learncoreskills/activity-kit";
import { describe, expect, it } from "vitest";

import { judgeCrate } from "../../../../shared/world-games/cratecrack";
import activity from "./index";

describe("bridge-down-number-line", () => {
  it("passes conformance", () => {
    expect(runConformance(activity, { folderName: "bridge-down-number-line" }).failures).toEqual([]);
  });

  it("always subtracts a one-digit number across a ten, and only loose-first then the rest is right", () => {
    for (const tier of [1, 2, 3]) {
      for (let seed = 1; seed <= 200; seed++) {
        const q = activity.generateQuestion(tier, seed);
        const { a, b, mode } = q["payload"] as { a: number; b: number; mode: string };
        const ones = a % 10;
        expect(mode).toBe(tier === 1 ? "see" : tier === 2 ? "dark" : "numbers");
        expect(a).toBeGreaterThan(20);
        expect(a).toBeLessThan(100);
        expect(ones).toBeGreaterThan(0);
        expect(b).toBeGreaterThan(ones); // the ten really is crossed
        expect(b).toBeLessThanOrEqual(9);
        const good = { first: ones, second: b - ones, early: false, left: a - b };
        const judge = (change: Partial<typeof good>) => judgeCrate({ a, b }, { ...good, ...change });
        expect(judge({})).toBe("right");
        expect(judge({ early: true })).toBe("early");
        expect(judge({ first: b })).toBe("whole");
        expect(judge({ second: 0 })).toBe("short");
        expect(judge({ second: b })).toBe("again");
        expect(judge({ left: a - b + 10 })).toBe("tenkept");
        expect(judge({ left: a - b - 10 })).toBe("tenoff");
        if (b - ones !== 5) expect(judge({ left: a - ones + (b - ones) })).toBe("digits");
        expect(activity.validateAnswer(q, "right").correct).toBe(true);
        expect(activity.validateAnswer(q, "count").correct).toBe(false);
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
