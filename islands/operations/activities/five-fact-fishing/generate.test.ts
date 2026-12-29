import { runConformance } from "@learncoreskills/activity-kit";
import { describe, expect, it } from "vitest";

import { checkOutcome } from "../../../../shared/world-games/defineGame";
import activity from "./index";

interface Cast {
  sign: "+" | "−";
  hide: number;
  shown: number[];
  bubbles: number[];
  pond: number[];
}

/** The fact as first, second, result, with `n` in the hidden place. */
const filled = ({ hide, shown }: Cast, n: number): number[] => [...shown.slice(0, hide), n, ...shown.slice(hide)];

/** Every fish that makes the sentence true. */
const solutions = (cast: Cast): number[] =>
  [0, 1, 2, 3, 4, 5].filter((n) => {
    const [a, b, r] = filled(cast, n) as [number, number, number];
    return (cast.sign === "+" ? a + b : a - b) === r;
  });

describe("five-fact-fishing", () => {
  it("passes conformance", () => {
    expect(runConformance(activity, { folderName: "five-fact-fishing" }).failures).toEqual([]);
  });

  it("asks facts within 5 with one true fish each, on every trip", () => {
    for (const tier of [1, 2, 3]) {
      const answers = new Set<number>();
      const places = new Set<string>();
      for (let seed = 1; seed <= 500; seed++) {
        const q = activity.generateQuestion(tier, seed);
        const { casts } = q["payload"] as { casts: Cast[] };
        expect(casts).toHaveLength(3);
        const right = casts.map((cast) => {
          const found = solutions(cast);
          expect(found).toHaveLength(1);
          const values = filled(cast, found[0]!);
          expect(cast.shown).toHaveLength(2);
          expect(Math.max(...values)).toBeLessThanOrEqual(5);
          expect(Math.min(...values)).toBeGreaterThanOrEqual(0);
          expect([...cast.pond].sort()).toEqual([0, 1, 2, 3, 4, 5]);
          const { hide } = cast;
          if (tier < 3) expect(hide).toBe(2);
          places.add(`${cast.sign}${String(hide)}`);
          answers.add(found[0]!);
          if (tier === 1) {
            expect(cast.bubbles).toEqual(values.slice(0, 2));
            expect(cast.bubbles[0]).toBeGreaterThan(0);
          } else expect(cast.bubbles).toEqual([]);
          return found[0]!;
        });
        // Both signs in tiers 1 and 2; in tier 3 a hidden start (add) and a hidden part of a sum (take apart).
        if (tier < 3) expect(new Set(casts.map((c) => c.sign)).size).toBe(2);
        else {
          expect(casts.some((c) => c.sign === "−" && c.hide === 0)).toBe(true);
          expect(casts.some((c) => c.sign === "+" && c.hide !== 2)).toBe(true);
        }
        expect(q.correctId).toBe(right.join(" "));
        expect(checkOutcome(q, right.join(" "))).toEqual({ correct: true });
        right.forEach((answer, i) => {
          for (let n = 0; n <= 5; n++) {
            if (n === answer) continue;
            const out = checkOutcome(q, `${String(i)}:${String(n)}`);
            expect(out.correct).toBe(false);
            expect(out.misconception).toBeDefined();
          }
        });
      }
      expect([...answers].sort()).toEqual([0, 1, 2, 3, 4, 5]);
      expect([...places].sort()).toEqual(tier < 3 ? ["+2", "−2"] : ["+0", "+1", "−0", "−1"]);
    }
  });

  it("speaks English and French and rolls new facts for new seeds", () => {
    for (const tier of [1, 2, 3]) {
      const shown = new Set<string>();
      for (let seed = 1; seed <= 20; seed++) {
        const q = activity.generateQuestion(tier, seed);
        for (const lang of ["en", "fr"] as const) {
          const text = JSON.stringify(activity.toPresentation!(q, lang).presentation);
          expect(text).not.toMatch(/undefined|§|ff\.|q\.factfish/);
          if (lang === "en") shown.add(text);
        }
      }
      expect(shown.size).toBeGreaterThan(1);
    }
  });
});
