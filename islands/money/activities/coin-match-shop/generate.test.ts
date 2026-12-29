import { runConformance } from "@learncoreskills/activity-kit";
import { describe, expect, it } from "vitest";

import { COINS, NOTES, type Money } from "../../../../shared/world-games/coinShop";
import activity from "./index";

describe("coin-match-shop", () => {
  it("passes conformance", () => {
    expect(runConformance(activity, { folderName: "coin-match-shop" }).failures).toEqual([]);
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

  it("pays each toy with exactly the pictured money, among look-alikes", () => {
    for (const tier of [1, 2, 3]) {
      const handed = new Set<string>();
      for (let seed = 1; seed <= 200; seed++) {
        const q = activity.generateQuestion(tier, seed);
        const { purse, prices, rubbing } = q["payload"] as { purse: Money[]; prices: Money[]; rubbing: boolean };
        const look = (m: Money): string => JSON.stringify([m.kind, rubbing ? "" : m.colour, m.big, m.kind === "coin" ? m.edge : "", m.emblem]);
        expect(rubbing).toBe(tier === 3);
        expect(purse).toHaveLength(tier === 1 ? 4 : 6);
        // No two pieces in the purse look the same as a price picture, so only one answer is right.
        expect(new Set(purse.map(look)).size).toBe(purse.length);
        expect(prices.map((p) => purse.find((m) => look(m) === look(p))!.id).join(".")).toBe(q.correctId);
        expect(new Set(prices.map((p) => p.id)).size).toBe(3);
        expect(prices.filter((p) => p.kind === "note")).toHaveLength(1);
        for (const p of prices) handed.add(p.id);
      }
      expect(handed.size).toBe(COINS.length + NOTES.length);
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
