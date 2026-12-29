import { runConformance } from "@learncoreskills/activity-kit";
import { describe, expect, it } from "vitest";

import activity from "./index";

type Scene = { cards: number[]; lost: number; ends: boolean; dots: boolean };

const roll = (tier: number, seed: number, lang: "en" | "fr" = "en") => {
  const q = activity.generateQuestion(tier, seed);
  const shown = activity.toPresentation!(q, lang);
  return { q, shown, scene: shown.presentation.scene as unknown as Scene };
};

const SHAPE: Record<number, { cards: number; lost: number }> = {
  1: { cards: 5, lost: 1 },
  2: { cards: 7, lost: 1 },
  3: { cards: 9, lost: 2 },
};

describe("missing-card-hard", () => {
  it("passes conformance", () => {
    expect(runConformance(activity, { folderName: "missing-card-hard" }).failures).toEqual([]);
  });

  it("takes cards out of a counting row within 0-10, and only the full row is right", () => {
    for (const tier of [1, 2, 3]) {
      const shape = SHAPE[tier]!;
      const lostNumbers = new Set<number>();
      for (let seed = 1; seed <= 300; seed++) {
        const { q, scene } = roll(tier, seed);
        expect(scene.cards).toHaveLength(shape.cards);
        expect(scene.lost).toBe(shape.lost);
        expect(scene.dots).toBe(tier === 1);
        // tier 3 shows the whole 0-10 row (the prompt says so); below that the first and last card are never lost
        const lo = tier === 3 ? 0 : scene.cards[0]!;
        const hi = tier === 3 ? 10 : scene.cards[scene.cards.length - 1]!;
        expect(lo).toBeGreaterThanOrEqual(0);
        expect(hi).toBeLessThanOrEqual(10);
        expect(hi - lo + 1).toBe(shape.cards + shape.lost);
        const line = Array.from({ length: hi - lo + 1 }, (_, i) => lo + i);
        const ok = (values: number[]) => activity.validateAnswer(q, values.join("-")).correct;
        expect(ok(line)).toBe(true);
        expect(ok(scene.cards)).toBe(false);
        // lost cards put on the end are only right when the end is where they came from (9 and 10 in tier 3)
        const onEnd = [...scene.cards, ...line.filter((n) => !scene.cards.includes(n))];
        expect(ok(onEnd)).toBe(onEnd.join("-") === line.join("-"));
        for (const n of line) if (!scene.cards.includes(n)) lostNumbers.add(n);
      }
      expect(lostNumbers.size).toBeGreaterThanOrEqual(tier === 3 ? 11 : 7);
    }
  });

  it("speaks English and French with no missing words", () => {
    for (const tier of [1, 2, 3]) {
      const shown = JSON.stringify([roll(tier, 1, "en").shown.presentation, roll(tier, 1, "fr").shown.presentation]);
      expect(shown).not.toMatch(/undefined|NaN|§|q\.cardgap|"cardgap\./);
    }
  });
});
