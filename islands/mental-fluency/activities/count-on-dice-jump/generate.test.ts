import { runConformance } from "@learncoreskills/activity-kit";
import { describe, expect, it } from "vitest";

import activity from "./index";

describe("count-on-dice-jump", () => {
  it("passes conformance", () => {
    expect(runConformance(activity, { folderName: "count-on-dice-jump" }).failures).toEqual([]);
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

  it("mostly counts on from the bigger number with a real die, within 20", () => {
    const hops: Record<number, [number, number]> = { 1: [2, 3], 2: [3, 5], 3: [4, 6] };
    for (const tier of [1, 2, 3]) {
      const sizes = new Set<number>();
      const dieFirst = new Set<boolean>();
      let adds = 0;
      for (let seed = 1; seed <= 200; seed++) {
        const q = activity.generateQuestion(tier, seed);
        const p = q["payload"] as { start: number; die: number; sign: string; marks: boolean; dieFirst: boolean };
        const add = p.sign === "+";
        const dir = add ? "on" : "back";
        const end = add ? p.start + p.die : p.start - p.die;
        expect(q.correctId).toBe(`${dir}:${p.die}:${end}`);
        expect(p.die).toBeLessThan(p.start);
        expect(p.die).toBeGreaterThanOrEqual(hops[tier]![0]);
        expect(p.die).toBeLessThanOrEqual(hops[tier]![1]);
        expect(end).toBeGreaterThanOrEqual(0);
        expect(end).toBeLessThanOrEqual(20);
        // Tier 1 stays inside one ten; tiers 2 and 3 cross it.
        expect(Math.floor(end / 10) !== Math.floor(p.start / 10)).toBe(tier > 1);
        expect(p.marks).toBe(tier <= 2);
        expect(activity.validateAnswer(q, `${dir}:${p.die}:${end + 1}`).correct).toBe(false);
        expect(activity.validateAnswer(q, `${dir}:${p.die - 1}:${end}`).correct).toBe(false);
        sizes.add(p.die);
        if (add) {
          adds++;
          dieFirst.add(p.dieFirst);
        }
      }
      expect(adds).toBeGreaterThan(130);
      expect(adds).toBeLessThan(200);
      expect(dieFirst.size).toBe(tier === 3 ? 2 : 1);
      expect(sizes.size).toBe(hops[tier]![1] - hops[tier]![0] + 1);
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
