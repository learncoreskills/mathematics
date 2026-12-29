import { runConformance } from "@learncoreskills/activity-kit";
import { describe, expect, it } from "vitest";

import activity from "./index";

describe("preschool-sort-and-count", () => {
  it("passes conformance", () => {
    expect(runConformance(activity, { folderName: "preschool-sort-and-count" }).failures).toEqual([]);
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

  it("asks for each crate's true count and the right most or fewest crate, from a mixed cart", () => {
    for (const tier of [1, 2, 3]) {
      for (let seed = 1; seed <= 100; seed++) {
        const q = activity.generateQuestion(tier, seed);
        const { crates, things, tiles, ask } = q["payload"] as {
          crates: { id: string }[];
          things: { id: string; crate: string }[];
          tiles: number[];
          ask?: "most" | "fewest";
        };
        const sizes = crates.map((c) => things.filter((t) => t.crate === c.id).length);
        expect(new Set(sizes).size).toBe(crates.length);
        for (const n of sizes) expect(tiles).toContain(n);
        expect(new Set(things.map((t) => t.id)).size).toBe(things.length);
        const expected = crates.map((c, i) => `${c.id}=${sizes[i]}`);
        expect(ask).toBe([undefined, "most", "fewest"][tier - 1]);
        if (ask) expected.push(`top=${crates[sizes.indexOf(ask === "most" ? Math.max(...sizes) : Math.min(...sizes))]!.id}`);
        expect(q.correctId).toBe(expected.join(","));
        // The cart is not already sorted.
        const runs = things.filter((t, i) => i === 0 || things[i - 1]!.crate !== t.crate).length;
        expect(runs).toBeGreaterThan(crates.length);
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
