import { runConformance } from "@learncoreskills/activity-kit";
import { describe, expect, it } from "vitest";

import activity from "./index";

describe("quick-twenty", () => {
  it("passes conformance", () => {
    expect(runConformance(activity, { folderName: "quick-twenty" }).failures).toEqual([]);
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

  it("accepts exactly the laps where every pair makes its sign, and never leaves a child stuck", () => {
    type Call = { op: "+" | "−"; target: number };
    for (const tier of activity.manifest.tiers as number[]) {
      for (let seed = 1; seed <= 100; seed++) {
        const q = activity.generateQuestion(tier, seed);
        const { tyres, calls } = q["payload"] as { tyres: number[]; calls: Call[] };
        expect(new Set(tyres).size).toBe(tyres.length);
        let laps = 0;
        const play = (left: number[], k: number, done: string[]): void => {
          const call = calls[k]!;
          let fitting = 0;
          for (const a of left) {
            for (const b of left) {
              if (a >= b) continue;
              const fits = (call.op === "+" ? a + b : b - a) === call.target;
              const path = [...done, `${a}+${b}`];
              if (fits) fitting++;
              if (fits && k < calls.length - 1) {
                play(left.filter((n) => n !== a && n !== b), k + 1, path);
                continue;
              }
              if (fits) laps++;
              expect(activity.validateAnswer(q, path.join("/")).correct, `t${tier} s${seed} ${path.join("/")}`).toBe(fits);
            }
          }
          expect(fitting, `t${tier} s${seed}: sign ${k + 1} cannot be made`).toBeGreaterThan(0);
        };
        play(tyres, 0, []);
        expect(laps).toBeGreaterThan(0);
        expect(calls.every((c) => c.target >= 1 && c.target <= 10)).toBe(true);
        expect(calls.some((c) => c.op === "−")).toBe(tier > 1);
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
