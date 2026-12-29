import { runConformance } from "@learncoreskills/activity-kit";
import { describe, expect, it } from "vitest";

import { checkOutcome } from "../../../../shared/world-games/defineGame";
import activity from "./index";

const RANGES: Record<number, [number, number]> = { 1: [4, 8], 2: [2, 8], 3: [1, 9] };

type Payload = { start: number; filled: number[] };

describe("preschool-make-ten", () => {
  it("passes conformance", () => {
    expect(runConformance(activity, { folderName: "preschool-make-ten" }).failures).toEqual([]);
  });

  it("asks for the partner that makes 10, over every number of the tier, and names each slip", () => {
    for (const tier of [1, 2, 3]) {
      const [lo, hi] = RANGES[tier]!;
      const seen = new Set<number>();
      for (let seed = 1; seed <= 200; seed++) {
        const q = activity.generateQuestion(tier, seed);
        const { start, filled } = q["payload"] as Payload;
        seen.add(start);
        expect(new Set(filled).size).toBe(start);
        expect(filled.every((i) => i >= 0 && i < 10)).toBe(true);
        expect(start + Number(q.correctId)).toBe(10);
        for (let n = 1; n <= 12; n++) {
          const out = checkOutcome(q, String(n));
          expect(out.correct).toBe(start + n === 10);
          if (!out.correct) expect(out.misconception).toBeDefined();
        }
      }
      expect([...seen].sort((a, b) => a - b)).toEqual(Array.from({ length: hi - lo + 1 }, (_, i) => lo + i));
    }
  });

  it("starts neighbouring seeds on different numbers", () => {
    for (const tier of [1, 2, 3]) {
      expect(activity.generateQuestion(tier, 1).correctId).not.toBe(activity.generateQuestion(tier, 2).correctId);
    }
  });

  it("speaks English and French", () => {
    for (const tier of [1, 2, 3]) {
      const q = activity.generateQuestion(tier, 1);
      for (const lang of ["en", "fr"] as const) {
        const shown = JSON.stringify(activity.toPresentation!(q, lang).presentation);
        expect(shown).not.toMatch(/undefined|§|tt\.|q\.tentray/);
      }
    }
  });
});
