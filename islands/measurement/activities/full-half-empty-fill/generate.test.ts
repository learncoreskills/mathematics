import { runConformance } from "@learncoreskills/activity-kit";
import { describe, expect, it } from "vitest";

import { bottleDeals, rangeOf, type BottleCard } from "../../../../shared/world-games/bottlestory.js";
import activity from "./index";

type Scene = { scene: { story: "drink" | "fill"; cards: BottleCard[] } };

describe("full-half-empty-fill", () => {
  it("passes conformance", () => {
    expect(runConformance(activity, { folderName: "full-half-empty-fill" }).failures).toEqual([]);
  });

  it("has one true order for every card set: no two cards can mean the same water", () => {
    for (const tier of [1, 2, 3]) {
      const deals = bottleDeals(tier);
      expect(deals.length).toBeGreaterThanOrEqual(9);
      for (const cards of deals) {
        expect(cards).toHaveLength(tier + 2);
        expect(cards.some((c) => c.word !== undefined)).toBe(true);
        const sorted = [...cards].sort((a, b) => rangeOf(a)[0] - rangeOf(b)[0]);
        for (let i = 1; i < sorted.length; i++) expect(rangeOf(sorted[i]!)[0]).toBeGreaterThan(rangeOf(sorted[i - 1]!)[1]);
      }
    }
  });

  it("asks for the order the story happens, from jumbled cards, in both languages", () => {
    for (const tier of [1, 2, 3]) {
      const stories = new Set<string>();
      for (let seed = 1; seed <= 40; seed++) {
        const q = activity.generateQuestion(tier, seed);
        const { story, cards } = (activity.toPresentation!(q, "en").presentation as unknown as Scene).scene;
        stories.add(story);
        const order = q.correctId!.split(",").map((id) => rangeOf(cards.find((c) => c.id === id)!)[0]);
        expect(order).toEqual([...order].sort((a, b) => (story === "drink" ? b - a : a - b)));
        expect(cards.map((c) => c.id).join(",")).not.toBe(q.correctId);
        expect(new Set(cards.map((c) => c.name)).size).toBe(cards.length);
        expect(activity.validateAnswer(q, q.correctId!).correct).toBe(true);
        expect(activity.validateAnswer(q, [...q.correctId!.split(",")].reverse().join(",")).correct).toBe(false);
        expect(JSON.stringify(activity.toPresentation!(q, "fr").presentation)).not.toMatch(/undefined|§/);
      }
      expect([...stories].sort()).toEqual(tier === 1 ? ["drink"] : ["drink", "fill"]);
    }
  });
});
