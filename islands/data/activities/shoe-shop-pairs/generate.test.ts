import { runConformance } from "@learncoreskills/activity-kit";
import { describe, expect, it } from "vitest";

import activity from "./index";

describe("shoe-shop-pairs", () => {
  it("passes conformance", () => {
    expect(runConformance(activity, { folderName: "shoe-shop-pairs" }).failures).toEqual([]);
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

  it("pairs only real partners and counts the pairs, not the things", () => {
    for (const tier of activity.manifest.tiers as number[]) {
      for (let seed = 1; seed <= 100; seed++) {
        const q = activity.generateQuestion(tier, seed);
        const { things } = q["payload"] as { things: { id: string; name: string; mate: string }[] };
        const parts = (q.correctId ?? "").split(",");
        const count = Number(parts.pop()!.slice(2));
        const pairs = parts.map((p) => p.split("+").map((id) => things.find((t) => t.id === id)!));
        expect(pairs.length).toBe(count);
        expect(count).toBeGreaterThanOrEqual(tier === 1 ? 2 : 3);
        expect(count).toBeLessThanOrEqual(tier === 1 ? 4 : 5);
        for (const [a, b] of pairs) {
          expect(a!.mate).toBe(b!.mate);
          // identical shoes in tiers 1-2; two different things that go together in tier 3
          expect(a!.name === b!.name).toBe(tier < 3);
        }
        const used = new Set(pairs.flat().map((t) => t.id));
        expect(used.size).toBe(count * 2);
        const lonely = things.filter((t) => !used.has(t.id));
        // none in tier 1; "some" (the tier 2 and 3 prompts) means two or three
        expect(lonely.length).toBeGreaterThanOrEqual(tier === 1 ? 0 : 2);
        expect(lonely.length).toBeLessThanOrEqual(tier === 1 ? 0 : 3);
        // a tier 3 leftover is a shop object that goes with nothing, never half of an unused pair
        if (tier === 3) for (const t of lonely) expect(["chair", "bell", "plant"]).toContain(t.mate);
        // a lonely thing has no partner anywhere on the shelf
        for (const t of lonely) expect(things.filter((o) => o.mate === t.mate)).toHaveLength(1);
      }
    }
  });

  it("varies the number of pairs and of singles, so the boxes must be counted", () => {
    for (const tier of activity.manifest.tiers as number[]) {
      const pairs = new Set<number>();
      const singles = new Set<number>();
      for (let seed = 1; seed <= 100; seed++) {
        const q = activity.generateQuestion(tier, seed);
        const parts = (q.correctId ?? "").split(",");
        const count = Number(parts.pop()!.slice(2));
        pairs.add(count);
        singles.add((q["payload"] as { things: unknown[] }).things.length - count * 2);
      }
      expect([...pairs].sort()).toEqual(tier === 1 ? [2, 3, 4] : [3, 4, 5]);
      expect([...singles].sort()).toEqual(tier === 1 ? [0] : [2, 3]);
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
