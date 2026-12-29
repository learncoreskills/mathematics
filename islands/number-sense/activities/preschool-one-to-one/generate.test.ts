import { runConformance } from "@learncoreskills/activity-kit";
import { describe, expect, it } from "vitest";

import activity from "./index";

describe("preschool-one-to-one", () => {
  it("passes conformance", () => {
    expect(runConformance(activity, { folderName: "preschool-one-to-one" }).failures).toEqual([]);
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

  it("keys the number of animals to touch, harder at each tier", () => {
    for (const tier of [1, 2, 3, 4]) {
      const answers = new Set<string>();
      for (let seed = 1; seed <= 200; seed++) {
        const q = activity.generateQuestion(tier, seed);
        const { critters, tiny, rack } = q["payload"] as { critters: { x: number; y: number; emoji: string; target: boolean }[]; tiny: boolean; rack: number[] };
        const n = critters.filter((c) => c.target).length;
        expect(q.correctId).toBe(String(n));
        expect(rack).toContain(n);
        expect(n).toBeLessThan(rack.at(-1)!);
        expect(critters.length - n > 0).toBe(tier >= 3);
        expect(tiny).toBe(tier === 4);
        expect(new Set(critters.filter((c) => !c.target).map((c) => c.emoji)).size).toBe(tier === 4 ? 2 : tier === 3 ? 1 : 0);
        // No two animals sit on top of each other.
        for (const [i, a] of critters.entries())
          for (const b of critters.slice(i + 1)) expect(Math.hypot(a.x - b.x, (a.y - b.y) * 0.85)).toBeGreaterThanOrEqual(tier === 4 ? 13 : 15);
        answers.add(q.correctId!);
      }
      expect(answers.size).toBeGreaterThanOrEqual(tier === 1 ? 3 : 4);
    }
  });

  it("varies the count from the first rounds and never replays a pond across tiers", () => {
    const spots = (tier: number, seed: number): string[] =>
      (activity.generateQuestion(tier, seed)["payload"] as { critters: { x: number; y: number }[] }).critters.map((c) => `${c.x}:${c.y}`);
    for (const tier of [2, 4]) {
      const first = new Set([1, 2, 3, 4].map((seed) => activity.generateQuestion(tier, seed).correctId));
      expect(first.size).toBeGreaterThan(1);
    }
    for (let seed = 1; seed <= 40; seed++) {
      const two = new Set(spots(2, seed));
      const four = spots(4, seed);
      expect(four.filter((p) => two.has(p)).length).toBeLessThan(four.length / 2);
    }
  });

  it("tells every round how to finish, in both languages", () => {
    for (const tier of [1, 2, 3, 4]) {
      const q = activity.generateQuestion(tier, 1);
      const prompt = (lang: "en" | "fr"): string => (activity.toPresentation!(q, lang).presentation as { prompt: string }).prompt;
      expect(prompt("en")).toContain("Tap the leaf");
      expect(prompt("fr")).toContain("Appuie sur la feuille");
    }
  });

  it("fills every prompt, hint and reason in both languages", () => {
    for (const tier of [1, 2, 3, 4]) {
      for (let seed = 1; seed <= 40; seed++) {
        const q = activity.generateQuestion(tier, seed);
        for (const lang of ["en", "fr"] as const) {
          const { presentation } = activity.toPresentation!(q, lang);
          expect(JSON.stringify(presentation)).not.toMatch(/undefined|\{kind\}|\{one\}|§/);
          const ui = (presentation as unknown as { scene: { ui: Record<string, string> } }).scene.ui;
          expect(ui["hint.2"]).toBeDefined();
          expect(Object.keys(JSON.parse(ui["reasonFor"]!) as object).length).toBe((q["optionIds"] as string[]).length - 1);
        }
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
