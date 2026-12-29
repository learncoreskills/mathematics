import { runConformance } from "@learncoreskills/activity-kit";
import { describe, expect, it } from "vitest";

import activity from "./index";

describe("preschool-is-zero-a-number", () => {
  it("passes conformance", () => {
    expect(runConformance(activity, { folderName: "preschool-is-zero-a-number" }).failures).toEqual([]);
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

  it("lets exactly the numbers through, 0 included, and picks the card for what is on the pond", () => {
    for (const tier of activity.manifest.tiers as number[]) {
      const counts = new Set<number>();
      let zeros = 0;
      for (let seed = 1; seed <= 200; seed++) {
        const q = activity.generateQuestion(tier, seed);
        const { cards, animal, pads } = q["payload"] as { cards: { id: string; face: string }[]; animal: string; pads: string[] };
        const many = pads.filter((p) => p === animal).length;
        counts.add(many);
        if (many === 0) zeros++;
        // Tier 3: the other animal is always there, so "no frogs" is never just an empty pond.
        if (tier === 3) expect(pads.some((p) => p !== "" && p !== animal)).toBe(true);
        const [sorting = "", picked] = (q.correctId ?? "").split(";");
        expect(sorting.split(",")).toEqual(cards.map((c) => `${c.id}=${/^\d+$/.test(c.face) ? "in" : "out"}`));
        expect(cards.find((c) => c.id === picked)?.face).toBe(String(many));
        expect(cards.some((c) => c.face === "0")).toBe(true);
        expect(cards.filter((c) => !/^\d+$/.test(c.face)).length).toBeGreaterThanOrEqual(2);
        expect(new Set(cards.map((c) => c.face)).size).toBe(cards.length);
        expect(cards.length).toBe(tier + 4);
        // At least three numbers to choose from when saying how many.
        expect(cards.filter((c) => /^\d+$/.test(c.face)).length).toBeGreaterThanOrEqual(3);
        const ids = q["optionIds"] as string[];
        expect(new Set(ids).size).toBe(ids.length);
      }
      // About half none, half some: tapping 0 without looking does not work.
      expect(zeros).toBeGreaterThan(75);
      expect(zeros).toBeLessThan(125);
      expect(counts.size).toBeGreaterThan(2);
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
