import { runConformance } from "@learncoreskills/activity-kit";
import { describe, expect, it } from "vitest";

import { checkOutcome } from "../../../../shared/world-games/defineGame";
import activity from "./index";

const RANGES: Record<number, [number, number]> = { 1: [5, 9], 2: [2, 8], 3: [1, 9] };

describe("make-ten-friends", () => {
  it("passes conformance", () => {
    expect(runConformance(activity, { folderName: "make-ten-friends" }).failures).toEqual([]);
  });

  it("asks for the partner of those aboard, over every number of the tier, and names each slip", () => {
    for (const tier of [1, 2, 3]) {
      const [lo, hi] = RANGES[tier]!;
      const seen = new Set<number>();
      for (let seed = 1; seed <= 200; seed++) {
        const q = activity.generateQuestion(tier, seed);
        const aboard = (q["payload"] as { aboard: number }).aboard;
        seen.add(aboard);
        expect(aboard + Number(q.correctId)).toBe(10);
        for (let n = 1; n <= 10; n++) {
          const out = checkOutcome(q, String(n));
          expect(out.correct).toBe(aboard + n === 10);
          if (!out.correct) expect(out.misconception).toBeDefined();
          // A full ferry with the wrong number named is its own slip (the ramp tiers only).
          if (tier < 3 && aboard + n !== 10) expect(checkOutcome(q, `n${String(n)}`)).toEqual({ correct: false, misconception: "named" });
        }
      }
      expect([...seen].sort((a, b) => a - b)).toEqual(Array.from({ length: hi - lo + 1 }, (_, i) => lo + i));
    }
  });

  it("speaks English and French", () => {
    for (const tier of [1, 2, 3]) {
      const q = activity.generateQuestion(tier, 1);
      for (const lang of ["en", "fr"] as const) {
        const shown = JSON.stringify(activity.toPresentation!(q, lang).presentation);
        expect(shown).not.toMatch(/undefined|§|fy\.|q\.ferry/);
      }
    }
  });
});
