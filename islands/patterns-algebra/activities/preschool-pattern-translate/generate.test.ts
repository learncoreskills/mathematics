import { runConformance } from "@learncoreskills/activity-kit";
import { describe, expect, it } from "vitest";

import activity from "./index";

describe("preschool-pattern-translate", () => {
  it("passes conformance", () => {
    expect(runConformance(activity, { folderName: "preschool-pattern-translate" }).failures).toEqual([]);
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

  it("accepts every one-to-one code and no other", () => {
    for (const tier of activity.manifest.tiers as number[]) {
      for (let seed = 1; seed <= 40; seed++) {
        const q = activity.generateQuestion(tier, seed);
        const { source, pieces, given } = q["rule"] as { source: string; pieces: string[]; given: string[] };
        const right = q.correctId!.split(".");
        // Swap in every other code: each letter gets any picture, shared or not.
        const letters = [...new Set(source)];
        let codes: string[][] = [[]];
        for (let n = 0; n < letters.length; n++) codes = codes.flatMap((c) => pieces.map((p) => [...c, p]));
        for (const code of codes) {
          const row = [...source].map((c) => code[letters.indexOf(c)]!);
          const good = new Set(code).size === code.length && given.every((g, i) => g === "" || g === row[i]);
          expect(activity.validateAnswer(q, row.join(".")).correct).toBe(good);
        }
        // One spot changed breaks the pattern.
        const spot = seed % right.length;
        const other = right.map((id, i) => (i === spot ? pieces.find((p) => p !== id)! : id));
        expect(activity.validateAnswer(q, other.join(".")).correct).toBe(false);
        expect(given.filter((g) => g !== "")).toHaveLength(tier === 3 ? 1 : 0);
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
