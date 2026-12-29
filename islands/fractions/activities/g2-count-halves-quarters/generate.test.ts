import { runConformance } from "@learncoreskills/activity-kit";
import { describe, expect, it } from "vitest";

import { stoneName, type StoneNamesPayload } from "../../../../shared/fractopia-games/stoneNames.js";
import activity from "./index";

/** The value of a written name, in quarters. */
function quartersIn(name: string): number {
  return name.split(" ").reduce((sum, part) => {
    const [n, d = "1"] = part.split("/");
    return sum + (Number(n) * 4) / Number(d);
  }, 0);
}

describe("g2-count-halves-quarters", () => {
  it("passes conformance", () => {
    expect(runConformance(activity, { folderName: "g2-count-halves-quarters" }).failures).toEqual([]);
  });

  it("fills a whole session at every tier, without asking for the same names twice", () => {
    for (const tier of [1, 2, 3]) {
      for (let seed = 1; seed <= 50; seed++) {
        const { questions } = activity.createSession(tier, seed);
        expect(new Set(questions.map((q) => q.correctId)).size).toBe(10);
      }
    }
  });

  it("writes each count so that it reads back as the same amount", () => {
    for (let v = 1; v <= 24; v++) {
      expect(quartersIn(stoneName(v, "1/2"))).toBe(v);
      expect(quartersIn(stoneName(v, "2/4"))).toBe(v);
    }
  });

  it("asks for the running count of the hops, among three different names", () => {
    for (const tier of [1, 2, 3]) {
      const sizes = new Set<string>();
      const halves = new Set<string>();
      const starts = new Set<number>();
      const paths = new Set<string>();
      let between = 0;
      for (let seed = 1; seed <= 200; seed++) {
        const q = activity.generateQuestion(tier, seed);
        const { start, hops, choices, keep, half } = q["payload"] as StoneNamesPayload;
        sizes.add([...new Set(hops)].sort().join("+"));
        halves.add(half);
        expect(keep).toBe(tier === 1 ? "all" : "last");
        starts.add(start);
        paths.add(q.correctId!);
        // Halves set off from a whole or a half.
        if (tier === 1) expect(start % 2).toBe(0);
        let at = start;
        const right = hops.map((hop, i) => {
          const before = at;
          at += hop;
          const offered = choices[i]!;
          expect(new Set(offered).size).toBe(3);
          expect(offered).toContain(at);
          expect(offered).not.toContain(before);
          expect(offered.every((v) => v > 0)).toBe(true);
          if (offered.some((v) => v > before && v < at)) between++;
          return at;
        });
        // Every count goes past 1.
        expect(at).toBeGreaterThan(4);
        expect(q.correctId).toBe(right.join("-"));
        expect(activity.validateAnswer(q, right.join("-")).correct).toBe(true);
        const tags = q["misconception"] as Record<string, string>;
        expect(Object.keys(tags)).toHaveLength(242);
        expect(tags[right.join("-")]).toBeUndefined();
      }
      // Halves, then steady quarters, then both.
      expect([...sizes]).toEqual([tier === 1 ? "2" : tier === 2 ? "1" : "1+2"]);
      expect([...halves].sort()).toEqual(tier === 2 ? ["1/2", "2/4"] : ["1/2"]);
      // Many different paths, including the one from zero.
      expect(starts.has(0)).toBe(true);
      expect(paths.size).toBeGreaterThanOrEqual(9);
      // With a half hop, a name can lie between the last stone and the right one: "the next bigger name" is not enough.
      expect(between > 0).toBe(tier !== 2);
    }
  });
});
