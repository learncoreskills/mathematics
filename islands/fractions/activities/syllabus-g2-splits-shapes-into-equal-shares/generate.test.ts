import { runConformance } from "@learncoreskills/activity-kit";
import { describe, expect, it } from "vitest";

import { cutAnswer } from "../../../../shared/fractopia-games/lineCutter.js";
import { places, wobblySizes, type WobblyCutPayload } from "../../../../shared/fractopia-games/wobblyCut.js";
import activity from "./index";

/** Every single move that makes the shares equal: which line, and where to. */
function fixes(p: WobblyCutPayload): { line: number; to: number }[] {
  const out: { line: number; to: number }[] = [];
  p.cuts.forEach((_, line) => {
    for (const to of places(p.food, p.length)) {
      if (p.cuts.includes(to)) continue;
      const sizes = wobblySizes(p.food, p.length, p.cuts.map((c, i) => (i === line ? to : c)));
      if (sizes.every((s) => s === p.length / p.shares)) out.push({ line, to });
    }
  });
  return out;
}

describe("syllabus-g2-splits-shapes-into-equal-shares", () => {
  it("passes conformance", () => {
    expect(runConformance(activity, { folderName: "syllabus-g2-splits-shapes-into-equal-shares" }).failures).toEqual([]);
  });

  it("starts unequal and can be made equal by moving exactly one line", () => {
    const seen = new Set<string>();
    for (const tier of [1, 2, 3]) {
      for (let seed = 1; seed <= 300; seed++) {
        const q = activity.generateQuestion(tier, seed);
        const p = q["payload"] as WobblyCutPayload;
        const size = p.length / p.shares;
        seen.add(`${tier} ${p.food} ${p.shares}`);
        const start = wobblySizes(p.food, p.length, p.cuts);
        expect(start).toHaveLength(p.shares);
        expect(start.every((s) => s === size)).toBe(false);
        expect(Math.min(...start)).toBeGreaterThanOrEqual(2);
        expect(new Set(p.cuts).size).toBe(p.cuts.length);

        const found = fixes(p);
        expect(found).toHaveLength(1);
        // Halves first, then quarters, then thirds.
        expect(p.shares).toBe([2, 4, 3][tier - 1]);
        const correct = cutAnswer(Array<number>(p.shares).fill(size));
        expect(q.correctId).toBe(correct);
        expect(activity.validateAnswer(q, correct).correct).toBe(true);
        expect(activity.validateAnswer(q, cutAnswer(start)).correct).toBe(false);
        // Tier 3 always leaves one share twice as big as it should be.
        if (tier === 3) expect(Math.max(...start)).toBe(2 * size);
        else expect(Math.max(...start)).toBeLessThan(2 * size);

        const tags = q["misconception"] as Record<string, string>;
        expect(tags[correct]).toBeUndefined();
        for (const id of q.optionIds!) if (id !== correct) expect(["near", "uneven", "line"]).toContain(tags[id]);
      }
    }
    expect([...seen].sort()).toEqual(["1 bar 2", "2 bar 4", "3 pizza 3", "3 sandwich 3"]);
  });
});
