import { runConformance } from "@learncoreskills/activity-kit";
import { describe, expect, it } from "vitest";

import activity from "./index";

type Scene = { stones: number; cards: number[]; dots: boolean };

const roll = (tier: number, seed: number, lang: "en" | "fr" = "en") => {
  const q = activity.generateQuestion(tier, seed);
  const shown = activity.toPresentation!(q, lang);
  return { q, shown, scene: shown.presentation.scene as unknown as Scene };
};

const SHAPE: Record<number, { stones: number; lost: number; top: number }> = {
  1: { stones: 5, lost: 1, top: 6 },
  2: { stones: 6, lost: 1, top: 10 },
  3: { stones: 7, lost: 2, top: 10 },
};

describe("line-up-the-cards", () => {
  it("passes conformance", () => {
    expect(runConformance(activity, { folderName: "line-up-the-cards" }).failures).toEqual([]);
  });

  it("asks for the whole counting line, with the lost cards inside it", () => {
    for (const tier of [1, 2, 3]) {
      const { stones, lost, top } = SHAPE[tier]!;
      const lostNumbers = new Set<number>();
      const seen = new Set<number>();
      for (let seed = 1; seed <= 300; seed++) {
        const { q, scene } = roll(tier, seed);
        expect(scene.stones).toBe(stones);
        expect(scene.cards).toHaveLength(stones - lost);
        const sorted = [...scene.cards].sort((a, b) => a - b);
        expect(scene.cards).not.toEqual(sorted);
        const min = sorted[0]!;
        const max = sorted[sorted.length - 1]!;
        // first and last card are there, so only one line of consecutive numbers fits the stones
        expect(max - min).toBe(stones - 1);
        expect(min).toBeGreaterThanOrEqual(0);
        expect(max).toBeLessThanOrEqual(top);
        const line = Array.from({ length: stones }, (_, i) => min + i);
        const ok = (values: number[]) => activity.validateAnswer(q, values.join("-")).correct;
        expect(ok(line)).toBe(true);
        expect(ok([...line].reverse())).toBe(false);
        expect(ok([...sorted, ...Array.from({ length: lost }, (_, i) => max + 1 + i)])).toBe(false);
        for (const n of line) {
          seen.add(n);
          if (!scene.cards.includes(n)) lostNumbers.add(n);
        }
      }
      expect([...seen].sort((a, b) => a - b)).toEqual(Array.from({ length: top + 1 }, (_, i) => i));
      // the lost number varies, so no single number can be learnt
      expect(lostNumbers.size).toBeGreaterThanOrEqual(tier === 1 ? 4 : 7);
    }
  });

  it("speaks English and French with no missing words", () => {
    for (const tier of [1, 2, 3]) {
      const shown = JSON.stringify([roll(tier, 1, "en").shown.presentation, roll(tier, 1, "fr").shown.presentation]);
      expect(shown).not.toMatch(/undefined|NaN|§|q\.cardline|"cardline\./);
    }
  });
});
