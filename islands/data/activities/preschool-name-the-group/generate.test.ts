import { runConformance } from "@learncoreskills/activity-kit";
import { describe, expect, it } from "vitest";

import { hasSign, SIGN_VALUES, type PenAnimal } from "../../../../shared/world-games/signs.js";

import activity from "./index";

describe("preschool-name-the-group", () => {
  it("passes conformance", () => {
    expect(runConformance(activity, { folderName: "preschool-name-the-group" }).failures).toEqual([]);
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

  it("has exactly the shared looks as the answer, and every other sign is true of some animals but not all", () => {
    for (const tier of activity.manifest.tiers as number[]) {
      for (let seed = 1; seed <= 300; seed++) {
        const q = activity.generateQuestion(tier, seed);
        const { animals, signs, need } = q["payload"] as { animals: PenAnimal[]; signs: { id: string }[]; need: number };
        const count = (id: string): number => animals.filter((a) => hasSign(a, id)).length;
        const shared = signs.map((s) => s.id).filter((id) => count(id) === animals.length);
        expect(animals.length).toBe(tier + 2);
        expect(shared).toHaveLength(need);
        expect(q.correctId).toBe([...shared].sort().join(","));
        for (const s of signs) expect(count(s.id)).toBeGreaterThan(0);
        // No unnamed look is shared by the whole pen.
        const all = Object.values(SIGN_VALUES).flat();
        expect(all.filter((v) => count(v) === animals.length).sort()).toEqual([...shared].sort());
        // At the top tier every wrong sign is a near miss, each broken by a different animal.
        if (tier === 3) {
          const breakers = signs.filter((s) => !shared.includes(s.id)).map((s) => animals.findIndex((a) => !hasSign(a, s.id)));
          for (const s of signs.filter((x) => !shared.includes(x.id))) expect(count(s.id)).toBe(animals.length - 1);
          expect(new Set(breakers).size).toBe(breakers.length);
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
