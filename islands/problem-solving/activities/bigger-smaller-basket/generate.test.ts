import { runConformance } from "@learncoreskills/activity-kit";
import { describe, expect, it } from "vitest";

import activity from "./index";

describe("bigger-smaller-basket", () => {
  it("passes conformance", () => {
    expect(runConformance(activity, { folderName: "bigger-smaller-basket" }).failures).toEqual([]);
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

  it("labels both baskets truthfully, with every word in every tier", () => {
    for (const tier of activity.manifest.tiers as number[]) {
      const used = new Set<string>();
      const answers = new Set<string>();
      const bigHolds = new Set<string>();
      for (let seed = 1; seed <= 200; seed++) {
        const q = activity.generateQuestion(tier, seed);
        const { baskets } = q["payload"] as { baskets: { cells: number[]; size: string }[] };
        const [a, b] = baskets.map((x) => x.cells.length) as [number, number];
        for (const basket of baskets) expect(new Set(basket.cells).size).toBe(basket.cells.length);
        expect(Math.min(a, b)).toBeGreaterThan(0);
        expect(Math.max(a, b)).toBeLessThanOrEqual(tier === 1 ? 6 : tier === 2 ? 8 : 10);
        const words = String(q.correctId).split(",") as [string, string];
        if (a === b) {
          expect(["same,same", "equal,equal"]).toContain(q.correctId);
        } else {
          expect(words).toEqual(a > b ? ["more", "fewer"] : ["fewer", "more"]);
          const big = baskets.findIndex((x) => x.size === "big");
          if (big >= 0) bigHolds.add(words[big]!);
        }
        for (const w of words) used.add(w);
        answers.add(String(q.correctId));
      }
      expect([...used].sort()).toEqual(["equal", "fewer", "more", "same"]);
      expect(answers.size).toBe(4);
      // big pieces are sometimes on the fuller basket and sometimes on the other one
      if (tier === 3) expect(bigHolds.size).toBe(2);
    }
  });

  it("never lets the card set or the side give the answer away", () => {
    for (const tier of activity.manifest.tiers as number[]) {
      const rightWord = new Set<string>();
      const unusedWord = new Set<string>();
      const orders = new Set<string>();
      for (let seed = 1; seed <= 200; seed++) {
        const q = activity.generateQuestion(tier, seed);
        const { cards } = q["payload"] as { cards: { id: string }[] };
        const offered = cards.map((c) => c.id).filter((id) => id === "same" || id === "equal");
        expect(offered.length).toBe(1);
        const [left, right] = String(q.correctId).split(",") as [string, string];
        if (left === right) rightWord.add(offered[0]!);
        else {
          unusedWord.add(offered[0]!);
          orders.add(`${left},${right}`);
        }
      }
      expect([...rightWord].sort()).toEqual(["equal", "same"]);
      expect([...unusedWord].sort()).toEqual(["equal", "same"]);
      expect([...orders].sort()).toEqual(["fewer,more", "more,fewer"]);
    }
  });

  it("mirrors the fuller basket between tiers for the same seed", () => {
    for (let seed = 1; seed <= 50; seed++) {
      const [one, two] = [1, 2].map((tier) => String(activity.generateQuestion(tier, seed).correctId));
      if (one!.startsWith("more")) expect(two).toBe("fewer,more");
      else if (one!.startsWith("fewer")) expect(two).toBe("more,fewer");
      else expect(two).not.toBe(one);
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
