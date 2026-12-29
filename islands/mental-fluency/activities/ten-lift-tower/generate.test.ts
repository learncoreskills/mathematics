import { runConformance } from "@learncoreskills/activity-kit";
import { describe, expect, it } from "vitest";

import { judgeLift } from "../../../../shared/world-games/liftmove";
import activity from "./index";

interface Payload {
  before: number;
  after: number;
  shown: number;
  back: boolean;
  cards: number[];
}

describe("ten-lift-tower", () => {
  it("passes conformance", () => {
    expect(runConformance(activity, { folderName: "ten-lift-tower" }).failures).toEqual([]);
  });

  it("asks a true ten-move question, with every ten card right in some samples", () => {
    for (const tier of [1, 2, 3]) {
      const used = new Set<number>();
      let cards: number[] = [];
      for (let seed = 1; seed <= 300; seed++) {
        const q = activity.generateQuestion(tier, seed);
        const p = q["payload"] as Payload;
        const move = p.after - p.before;
        cards = p.cards;
        used.add(move);
        expect(p.cards).toContain(move);
        expect(p.back).toBe(tier === 3);
        const answer = p.back ? p.shown - move : p.shown + move;
        const start = p.back ? answer : p.shown;
        for (const n of [p.before, p.shown, start]) {
          expect(n).toBeGreaterThanOrEqual(10);
          expect(n).toBeLessThanOrEqual(99);
        }
        for (const n of [p.after, answer]) {
          expect(n).toBeGreaterThanOrEqual(1);
          expect(n).toBeLessThanOrEqual(99);
        }
        // Nothing to copy: the blue answer is not written anywhere on the red lift.
        expect([p.before, p.after]).not.toContain(answer);
        expect(judgeLift({ move, shown: p.shown, back: p.back }, move, answer)).toBe("right");
        expect(activity.validateAnswer(q, "right").correct).toBe(true);
        expect(activity.validateAnswer(q, "floor").correct).toBe(false);
      }
      // One-floor cards are only ever traps: the lifts always move by tens.
      expect([...used].sort()).toEqual(cards.filter((card) => Math.abs(card) >= 10).sort());
      if (tier === 2) expect(cards).toEqual([10, -10, 1, -1]);
    }
  });

  it("names the slip", () => {
    const forward = { move: 10, shown: 34, back: false };
    expect(judgeLift(forward, -10, 24)).toBe("way");
    expect(judgeLift(forward, 1, 35)).toBe("size");
    expect(judgeLift(forward, 10, 35)).toBe("place");
    expect(judgeLift(forward, 10, 54)).toBe("floor");
    const back = { move: 20, shown: 72, back: true };
    expect(judgeLift(back, 20, 52)).toBe("right");
    expect(judgeLift(back, 20, 92)).toBe("forward");
    expect(judgeLift(back, 20, 70)).toBe("place");
  });

  it("speaks English and French", () => {
    for (const tier of [1, 2, 3]) {
      for (let seed = 1; seed <= 20; seed++) {
        const q = activity.generateQuestion(tier, seed);
        for (const lang of ["en", "fr"] as const) {
          const shown = JSON.stringify(activity.toPresentation!(q, lang).presentation);
          expect(shown).not.toContain("undefined");
          expect(shown).not.toContain("§");
        }
      }
    }
  });
});
