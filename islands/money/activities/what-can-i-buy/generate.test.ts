import { runConformance } from "@learncoreskills/activity-kit";
import { describe, expect, it } from "vitest";

import activity from "./index";

describe("what-can-i-buy", () => {
  it("passes conformance", () => {
    expect(runConformance(activity, { folderName: "what-can-i-buy" }).failures).toEqual([]);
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

  it("pays for exactly the things that are sold, with both kinds in every round", () => {
    const sold = new Set(["teddy", "ball", "bread", "icecream", "crayons", "socks", "bus", "haircut", "carousel", "train", "cinema", "shell-shop", "flower-shop", "apple-shop"]);
    for (const tier of [1, 2, 3]) {
      for (let seed = 1; seed <= 200; seed++) {
        const q = activity.generateQuestion(tier, seed);
        const ids = (q["payload"] as { things: { id: string }[] }).things.map((t) => t.id);
        expect(new Set(ids).size).toBe(tier === 1 ? 5 : 6);
        expect(q.correctId).toBe(ids.map((id) => (sold.has(id) ? "pay" : "free")).join(","));
        const paid = ids.filter((id) => sold.has(id)).length;
        expect(paid).toBeGreaterThanOrEqual(2);
        expect(ids.length - paid).toBeGreaterThanOrEqual(2);
        if (tier === 3) expect(ids.filter((id) => id.includes("-"))).toHaveLength(4);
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
