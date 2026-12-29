import { runConformance } from "@learncoreskills/activity-kit";
import { describe, expect, it } from "vitest";

import { SHOP_THINGS, SHOP_TIERS, judgeShelf, type ShopItem, type ShopSolid } from "../../../../shared/world-games/labelfix";

import activity from "./index";

const roll = (tier: number, seed: number) => {
  const q = activity.generateQuestion(tier, seed);
  return { q, ...(q["payload"] as { items: ShopItem[]; pictures: boolean; solids: ShopSolid[] }) };
};

describe("syllabus-g1-matches-3d-shapes-to-objects", () => {
  it("passes conformance", () => {
    expect(runConformance(activity, { folderName: "syllabus-g1-matches-3d-shapes-to-objects" }).failures).toEqual([]);
  });

  it("draws every thing from its own solid and mixes up some tags, never all", () => {
    for (const tier of [1, 2, 3]) {
      const rules = SHOP_TIERS[tier]!;
      const counts = new Set<number>();
      const seen = new Set<ShopSolid>();
      for (let seed = 1; seed <= 200; seed++) {
        const { items, solids } = roll(tier, seed);
        expect(items).toHaveLength(rules.things);
        expect(new Set(items.map((i) => i.solid)).size).toBe(items.length);
        for (const item of items) {
          seen.add(item.solid);
          expect((SHOP_THINGS[item.solid] as readonly string[]).includes(item.thing)).toBe(true);
          expect(solids).toContain(item.tag);
          expect(item.solid === "cube" && item.tag === "cuboid").toBe(false);
          if (tier < 3) expect(item.turn).toBe(0);
        }
        const wrong = items.filter((i) => i.tag !== i.solid).length;
        expect(wrong).toBeLessThan(items.length);
        counts.add(wrong);
      }
      expect([...counts].sort()).toEqual(tier === 1 ? [1, 2] : tier === 2 ? [1, 2, 3] : [2, 3]);
      expect(seen.size).toBe(rules.solids.length);
    }
  });

  it("opens the shop only when every thing has its solid's name", () => {
    for (const tier of [1, 2, 3]) {
      for (let seed = 1; seed <= 60; seed++) {
        const { q, items } = roll(tier, seed);
        const fixed = items.map((i) => i.solid);
        const found = items.map((i) => i.tag);
        expect(judgeShelf(items, fixed)).toBe("right");
        expect(judgeShelf(items, found)).toBe("missed");
        const good = items.findIndex((i) => i.tag === i.solid);
        const other: ShopSolid = fixed[good] === "sphere" ? "cone" : "sphere";
        expect(judgeShelf(items, fixed.map((s, i) => (i === good ? other : s)))).toBe("spoiled");
        expect(activity.validateAnswer(q, "right").correct).toBe(true);
        for (const bad of ["missed", "spoiled", "still", "squarer"]) expect(activity.validateAnswer(q, bad).correct).toBe(false);
      }
    }
  });

  it("speaks French with no missing words", () => {
    for (const tier of [1, 2, 3]) {
      for (let seed = 1; seed <= 40; seed++) {
        const fr = JSON.stringify(activity.toPresentation!(roll(tier, seed).q, "fr").presentation);
        expect(fr).not.toContain("§");
        expect(fr).not.toContain("undefined");
      }
    }
  });
});
