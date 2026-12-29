import { runConformance } from "@learncoreskills/activity-kit";
import { describe, expect, it } from "vitest";

import activity from "./index";

describe("preschool-how-many-all-together", () => {
  it("passes conformance", () => {
    expect(runConformance(activity, { folderName: "preschool-how-many-all-together" }).failures).toEqual([]);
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

  it("answers with the number of fruit to move, never with one pile or a fixed place in the choices", () => {
    const ranges: Record<number, [number, number, number]> = { 1: [1, 2, 5], 2: [2, 4, 8], 3: [3, 6, 10] };
    for (const tier of [1, 2, 3]) {
      const [parts, lo, hi] = ranges[tier]!;
      const ranks = new Set<number>();
      const totals = new Set<number>();
      for (let seed = 1; seed <= 200; seed++) {
        const q = activity.generateQuestion(tier, seed);
        const { piles, choices, counted } = q["payload"] as { piles: { count: number; emoji: string }[]; choices: number[]; counted: string[] };
        const total = piles.reduce((sum, p) => sum + p.count, 0);
        expect(piles).toHaveLength(parts);
        expect(new Set(piles.map((p) => p.emoji)).size).toBe(parts);
        expect(total).toBeGreaterThanOrEqual(lo);
        expect(total).toBeLessThanOrEqual(hi);
        expect(counted).toHaveLength(total);
        expect(q.correctId).toBe(String(total));
        expect(choices.every((c) => c >= 1 && c <= 10)).toBe(true);
        expect(choices).toContain(total);
        ranks.add(choices.indexOf(total));
        totals.add(total);
      }
      expect(ranks.size).toBe(tier === 1 ? 3 : 4);
      expect(totals.size).toBe(hi - lo + 1);
    }
  });

  it("never asks for the same total two rounds running", () => {
    for (const tier of [1, 2, 3] as const) {
      for (let seed = 1; seed <= 50; seed++) {
        const answers = activity.createSession(tier, seed, { questionCount: 10 }).questions.map((q) => q.correctId);
        expect(answers).toHaveLength(10);
        answers.slice(1).forEach((answer, i) => expect(answer).not.toBe(answers[i]));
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
