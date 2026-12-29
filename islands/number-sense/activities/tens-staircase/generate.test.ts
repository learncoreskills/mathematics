import { runConformance } from "@learncoreskills/activity-kit";
import { describe, expect, it } from "vitest";

import activity from "./index";

type Payload = { mode: "chant" | "on" | "find"; built: number; target: number; choices: number[][]; board: number[] };

const SEEDS = 200;
const roll = (tier: number, seed: number) => {
  const q = activity.generateQuestion(tier, seed);
  return { q, p: q["payload"] as Payload };
};

describe("tens-staircase", () => {
  it("passes conformance", () => {
    expect(runConformance(activity, { folderName: "tens-staircase" }).failures).toEqual([]);
  });

  it("tier 1 chants every ten up to 100, among one non-ten and one other ten", () => {
    for (let seed = 1; seed <= SEEDS; seed++) {
      const { q, p } = roll(1, seed);
      expect(p.mode).toBe("chant");
      expect(p.choices).toHaveLength(10 - p.built);
      const chant: number[] = [];
      p.choices.forEach((signs, i) => {
        const right = (p.built + i + 1) * 10;
        expect(new Set(signs).size).toBe(3);
        expect(signs).toContain(right);
        const wrong = signs.filter((n) => n !== right);
        expect(wrong.filter((n) => n % 10 === 0)).toHaveLength(1);
        chant.push(right);
      });
      expect(chant.at(-1)).toBe(100);
      expect(activity.validateAnswer(q, `chant:${chant.join("-")}`).correct).toBe(true);
    }
  });

  it("tiers 2 and 3 are right only at the flag number, which is never a full staircase", () => {
    for (const tier of [2, 3]) {
      for (let seed = 1; seed <= SEEDS; seed++) {
        const { q, p } = roll(tier, seed);
        expect(p.mode).toBe(tier === 2 ? "on" : "find");
        expect(p.target % 10).toBe(0);
        expect(p.target).toBeLessThanOrEqual(100);
        expect(p.target - p.built * 10).toBeGreaterThanOrEqual(tier === 2 ? 30 : 20);
        for (let top = 10; top <= 120; top += 10) expect(activity.validateAnswer(q, `top:${String(top)}`).correct).toBe(top === p.target);
      }
    }
  });

  it("tier 2 offers all ten tens for each new step and stops short of 100", () => {
    for (let seed = 1; seed <= SEEDS; seed++) {
      const { p } = roll(2, seed);
      expect([...p.board].sort((a, b) => a - b)).toEqual([10, 20, 30, 40, 50, 60, 70, 80, 90, 100]);
      expect(p.target).toBeLessThanOrEqual(90);
    }
  });

  it("speaks English and French with no missing word", () => {
    for (const tier of [1, 2, 3]) {
      for (let seed = 1; seed <= 30; seed++) {
        const { q } = roll(tier, seed);
        for (const lang of ["en", "fr"] as const) {
          const shown = JSON.stringify(activity.toPresentation!(q, lang));
          expect(shown).not.toContain("undefined");
          expect(shown).not.toContain("§");
          expect(shown).not.toMatch(/\{[at]\}/);
        }
      }
    }
  });
});
