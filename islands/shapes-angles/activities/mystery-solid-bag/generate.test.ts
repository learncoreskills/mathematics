import { runConformance } from "@learncoreskills/activity-kit";
import { describe, expect, it } from "vitest";

import { SOLIDS, SOLID_FEELS, type Bag, type Solid } from "../../../../shared/world-games/solidbag";

import activity from "./index";

const roll = (tier: number, seed: number) => {
  const q = activity.generateQuestion(tier, seed);
  return { q, ...(q["payload"] as { bags: Bag[]; pictures: boolean; keep: boolean }), answer: q.correctId as Solid };
};

const touch = (feels: readonly string[]): string => [...feels].sort().join(",");

describe("mystery-solid-bag", () => {
  it("passes conformance", () => {
    expect(runConformance(activity, { folderName: "mystery-solid-bag" }).failures).toEqual([]);
  });

  it("gives every solid its own feel, always with five spots", () => {
    expect(new Set(SOLIDS.map((s) => touch(SOLID_FEELS[s]))).size).toBe(6);
    for (const s of SOLIDS) expect(SOLID_FEELS[s]).toHaveLength(5);
  });

  it("hides the answer's own feel in exactly one bag, and asks for all six solids", () => {
    for (const tier of [1, 2, 3]) {
      const seen = new Set<Solid>();
      for (let seed = 1; seed <= 150; seed++) {
        const { bags, answer } = roll(tier, seed);
        seen.add(answer);
        expect(bags).toHaveLength(tier === 3 ? 3 : 1);
        expect(new Set(bags.map((b) => b.solid)).size).toBe(bags.length);
        expect(bags.filter((b) => touch(b.feels) === touch(SOLID_FEELS[answer]))).toHaveLength(1);
        for (const bag of bags) expect(touch(bag.feels)).toBe(touch(SOLID_FEELS[bag.solid]));
      }
      expect(seen.size).toBe(6);
    }
  });

  it("takes away help from tier to tier, and the answer can sit in any bag", () => {
    expect([1, 2, 3].map((tier) => [roll(tier, 1).pictures, roll(tier, 1).keep])).toEqual([
      [true, true],
      [false, false],
      [false, true],
    ]);
    const places = new Set(
      Array.from({ length: 100 }, (_, i) => {
        const { bags, answer } = roll(3, i + 1);
        return bags.findIndex((b) => b.solid === answer);
      }),
    );
    expect(places.size).toBe(3);
  });

  it("accepts only the right solid and speaks French", () => {
    for (const tier of [1, 2, 3]) {
      for (let seed = 1; seed <= 20; seed++) {
        const { q, answer } = roll(tier, seed);
        for (const s of SOLIDS) expect(activity.validateAnswer(q, s).correct).toBe(s === answer);
        const fr = JSON.stringify(activity.toPresentation!(q, "fr").presentation);
        expect(fr).not.toContain("§");
        expect(fr).not.toContain("undefined");
      }
    }
  });
});
