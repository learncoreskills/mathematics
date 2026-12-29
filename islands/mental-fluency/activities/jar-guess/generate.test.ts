import { runConformance } from "@learncoreskills/activity-kit";
import { describe, expect, it } from "vitest";

import activity from "./index";

describe("jar-guess", () => {
  it("passes conformance", () => {
    expect(runConformance(activity, { folderName: "jar-guess" }).failures).toEqual([]);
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

  it("asks for the one 'about' number closest to the pellets in the jar", () => {
    for (const tier of activity.manifest.tiers as number[]) {
      const answers = new Set<string>();
      for (let seed = 1; seed <= 200; seed++) {
        const q = activity.generateQuestion(tier, seed);
        const { pellets, choices } = q["payload"] as { pellets: { cell: number }[]; choices: { id: string }[] };
        const count = pellets.length;
        const gaps = choices.map((c) => Math.abs(Number(c.id) - count)).sort((a, b) => a - b);
        const best = Number(q.correctId);
        expect(Math.abs(best - count)).toBe(gaps[0]);
        // Never near a halfway point: the next "about" number is clearly further away.
        expect(gaps[1]! - gaps[0]!).toBeGreaterThanOrEqual(3);
        expect(new Set(pellets.map((p) => p.cell)).size).toBe(count);
        expect(Math.max(...pellets.map((p) => p.cell))).toBeLessThan(24);
        answers.add(q.correctId!);
      }
      // Tier 1 offers 2 choices, tier 2 offers 3, tier 3 offers 4, and each one is sometimes right.
      expect(answers.size).toBe(tier + 1);
    }
  });

  it("puts fewer, exactly and more pellets than every 'about' number in the jar", () => {
    for (const tier of activity.manifest.tiers as number[]) {
      const sides = new Map<string, Set<number>>();
      for (let seed = 1; seed <= 200; seed++) {
        const q = activity.generateQuestion(tier, seed);
        const { pellets } = q["payload"] as { pellets: unknown[] };
        const side = Math.sign(pellets.length - Number(q.correctId));
        sides.set(q.correctId!, (sides.get(q.correctId!) ?? new Set<number>()).add(side));
      }
      const offered = [[5, 10], [5, 10, 20], [5, 10, 15, 20]][tier - 1];
      expect([...sides.keys()].map(Number).sort((a, b) => a - b)).toEqual(offered);
      for (const seen of sides.values()) expect(seen.size).toBe(3);
    }
  });

  it("makes each offered choice right a fair share of the time", () => {
    for (const tier of activity.manifest.tiers as number[]) {
      const wins = new Map<string, number>();
      for (let seed = 1; seed <= 600; seed++) {
        const id = activity.generateQuestion(tier, seed).correctId!;
        wins.set(id, (wins.get(id) ?? 0) + 1);
      }
      for (const n of wins.values()) expect(n).toBeGreaterThan((600 / (tier + 1)) * 0.75);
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
