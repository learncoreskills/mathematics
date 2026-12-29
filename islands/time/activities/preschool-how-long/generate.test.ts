import { runConformance } from "@learncoreskills/activity-kit";
import { describe, expect, it } from "vitest";

import { LONG_THINGS } from "../../../../shared/world-games/howlong.js";
import activity from "./index";

describe("preschool-how-long", () => {
  it("passes conformance", () => {
    expect(runConformance(activity, { folderName: "preschool-how-long" }).failures).toEqual([]);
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

  it("always marks the really longer (or shorter) activity, over many seeds", () => {
    const size = (id: string): number => LONG_THINGS.find((t) => t.id === id)!.size;
    for (const tier of [1, 2]) {
      const seen = new Set<string>();
      for (let seed = 1; seed <= 200; seed++) {
        const q = activity.generateQuestion(tier, seed);
        const [a, b] = q["optionIds"] as [string, string];
        const gap = Math.abs(size(a) - size(b));
        if (tier === 1) expect(gap).toBeGreaterThanOrEqual(2);
        else expect(gap).toBe(1);
        const long = size(a) > size(b) ? a : b;
        const askLong = String(q["promptKey"]).endsWith("Long");
        expect(q.correctId).toBe(askLong ? long : long === a ? b : a);
        seen.add(`${String(askLong)} ${String(q.correctId === a)}`);
      }
      expect(seen.size).toBe(4); // both words, answer on both sides
    }
  });

  it("puts every card on the true side of the star activity, with no fixed split", () => {
    const size = (id: string): number => LONG_THINGS.find((t) => t.id === id)!.size;
    const splits = new Set<string>();
    for (let seed = 1; seed <= 200; seed++) {
      const q = activity.generateQuestion(3, seed);
      const { star, cards } = q["payload"] as { star: { id: string }; cards: { id: string }[] };
      const sides = cards.map((c) => {
        expect(size(c.id)).not.toBe(size(star.id));
        return size(c.id) < size(star.id) ? "short" : "long";
      });
      expect(q.correctId).toBe(cards.map((c, i) => `${c.id}=${sides[i]!}`).join(","));
      expect(new Set(sides).size).toBe(2);
      splits.add(`${String(sides.filter((s) => s === "short").length)}/${String(sides.length)}`);
    }
    expect(splits.size).toBeGreaterThanOrEqual(4);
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
