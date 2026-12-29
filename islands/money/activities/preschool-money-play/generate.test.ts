import { runConformance } from "@learncoreskills/activity-kit";
import { describe, expect, it } from "vitest";

import activity from "./index";

describe("preschool-money-play", () => {
  it("passes conformance", () => {
    expect(runConformance(activity, { folderName: "preschool-money-play" }).failures).toEqual([]);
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

  it("pays one toy per coin or note, and no lazy rule wins", () => {
    for (const tier of activity.manifest.tiers as number[]) {
      const answers = new Set<string>();
      for (let seed = 1; seed <= 200; seed++) {
        const q = activity.generateQuestion(tier, seed);
        const { customers } = q["payload"] as { customers: { hand: string[]; wants: string[] }[] };
        const paid = customers.map((c) => c.hand.filter((t) => t === "coin" || t === "note").length);
        expect(q.correctId).toBe(paid.join("."));
        expect(activity.validateAnswer(q, paid.join(".")).correct).toBe(true);
        expect(new Set(paid).size).toBeGreaterThan(1);
        customers.forEach((c, i) => expect(paid[i]).toBeLessThanOrEqual(c.wants.length));
        // Neither "give every wished toy" nor, past tier 1, "count everything in the hand" works.
        expect(q.correctId).not.toBe(customers.map((c) => c.wants.length).join("."));
        if (tier === 2) expect(paid).toContain(0);
        if (tier === 3) {
          expect(customers.every((c) => c.hand.length === 3)).toBe(true);
          expect(q.correctId).not.toBe("3.3.3");
        }
        answers.add(paid.join("."));
      }
      expect(answers.size).toBeGreaterThanOrEqual(6);
    }
  });

  it("lets any place in the queue pay or not, already within the first puzzles", () => {
    for (const tier of activity.manifest.tiers as number[]) {
      const rounds = Array.from({ length: 12 }, (_, i) => String(activity.generateQuestion(tier, i + 1).correctId).split(".").map(Number));
      for (const place of [0, 1, 2]) {
        // Money and no money in every place (tier 3 rarely has an empty-handed friend, so "fewer than three" counts).
        expect(rounds.some((r) => r[place]! > 0), `tier ${tier} place ${place} pays`).toBe(true);
        expect(rounds.some((r) => r[place]! < (tier === 3 ? 3 : 1)), `tier ${tier} place ${place} pays less`).toBe(true);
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
