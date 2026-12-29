import { runConformance } from "@learncoreskills/activity-kit";
import { describe, expect, it } from "vitest";

import { SUN_POOLS, type SunPart } from "../../../../shared/world-games/sunmoon.js";
import activity from "./index";

describe("sun-moon-sort", () => {
  it("passes conformance", () => {
    expect(runConformance(activity, { folderName: "sun-moon-sort" }).failures).toEqual([]);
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

  it("mixes up the baskets so every picture has one place and no shortcut wins", () => {
    const baskets = { 1: ["day", "night"], 2: ["morning", "evening"], 3: ["morning", "midday", "evening", "night"] } as const;
    for (const tier of [1, 2, 3] as const) {
      const moved = new Set<number>();
      const fills = new Set<string>();
      for (let seed = 1; seed <= 200; seed++) {
        const q = activity.generateQuestion(tier, seed);
        const { cards } = q["payload"] as { cards: { id: string; at: string }[] };
        const pairs = q.correctId!.split(",").map((p) => p.split("=") as [string, SunPart]);
        expect(cards).toHaveLength(tier === 1 ? 5 : 6);
        expect(new Set(cards.map((c) => c.id)).size).toBe(cards.length);
        expect(new Set(pairs.map(([, part]) => part))).toEqual(new Set(baskets[tier]));
        for (const [i, [id, part]] of pairs.entries()) {
          expect(id).toBe(cards[i]!.id);
          const homes = Object.entries(SUN_POOLS[tier]).filter(([, pool]) => pool.some((e) => e.id === id));
          expect(homes.map(([p]) => p)).toEqual([part]);
        }
        const out = cards.filter((c, i) => c.at !== pairs[i]![1]).length;
        expect(out).toBeGreaterThanOrEqual(tier + 1);
        expect(out).toBeLessThan(cards.length);
        moved.add(out);
        const shares = baskets[tier].map((b) => pairs.filter(([, p]) => p === b).length);
        expect(Math.max(...shares) - Math.min(...shares)).toBeLessThanOrEqual(1);
        for (const b of baskets[tier]) expect(cards.filter((c) => c.at === b).length).toBeLessThanOrEqual(tier === 3 ? 3 : 4);
        fills.add(shares.join("-"));
        const untouched = cards.map((c) => `${c.id}=${c.at}`).join(",");
        expect(activity.validateAnswer(q, untouched).correct).toBe(false);
        expect((q["misconception"] as Record<string, string>)[untouched]).toBe("still");
      }
      expect(moved.size).toBeGreaterThan(1);
      // Six pictures in two baskets always end three and three; the other tiers vary which basket gets more.
      expect(fills.size > 1).toBe(tier !== 2);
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
