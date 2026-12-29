import { runConformance } from "@learncoreskills/activity-kit";
import { describe, expect, it } from "vitest";

import activity from "./index";

type Card = { kind: string; n: number; cells: number[] };

const RANGE: Record<number, [number, number]> = { 1: [1, 5], 2: [3, 8], 3: [4, 10] };

const roll = (tier: number, seed: number) => {
  const q = activity.generateQuestion(tier, seed);
  return { q, cards: (q["payload"] as { cards: Card[] }).cards };
};

/** The places whose card shows as many as the card before, worked out from the cards alone. */
const matches = (cards: Card[]): number[] => cards.flatMap((card, i) => (i > 0 && card.n === cards[i - 1]!.n ? [i + 1] : []));

describe("dot-pattern-snap", () => {
  it("passes conformance", () => {
    expect(runConformance(activity, { folderName: "dot-pattern-snap" }).failures).toEqual([]);
  });

  it("keys exactly the cards that match the one before, drawn another way", () => {
    for (const tier of [1, 2, 3]) {
      for (let seed = 1; seed <= 200; seed++) {
        const { q, cards } = roll(tier, seed);
        const places = matches(cards);
        expect(places.length).toBeGreaterThanOrEqual(2);
        expect(places.length).toBeLessThanOrEqual(3);
        expect(q.correctId).toBe(places.join("-"));
        expect(activity.validateAnswer(q, places.join("-")).correct).toBe(true);
        expect(activity.validateAnswer(q, "0").correct).toBe(false);
        const [lo, hi] = RANGE[tier]!;
        for (const card of cards) {
          expect(card.n).toBeGreaterThanOrEqual(lo);
          expect(card.n).toBeLessThanOrEqual(hi);
          if (card.kind === "pebbles") expect(card.cells.length).toBe(card.n);
          if (card.n > 5) expect(card.kind).not.toBe("pebbles");
        }
        for (const place of places) {
          const [a, b] = [cards[place - 2]!, cards[place - 1]!];
          expect(a.kind !== b.kind || a.cells.join() !== b.cells.join()).toBe(true);
        }
        if (tier === 3) cards.slice(1).forEach((card, i) => expect(Math.abs(card.n - cards[i]!.n)).toBeLessThanOrEqual(1));
      }
    }
  });

  it("cannot be won by a habit: no fixed set of places and no look-at-the-picture rule wins often", () => {
    for (const tier of [1, 2, 3]) {
      const keys = new Map<string, number>();
      let byKind = 0;
      for (let seed = 1; seed <= 300; seed++) {
        const { q, cards } = roll(tier, seed);
        keys.set(q.correctId!, (keys.get(q.correctId!) ?? 0) + 1);
        const otherKind = cards.flatMap((card, i) => (i > 0 && card.kind !== cards[i - 1]!.kind ? [i + 1] : []));
        if (otherKind.join("-") === q.correctId) byKind++;
      }
      expect(Math.max(...keys.values())).toBeLessThan(60);
      expect(byKind).toBeLessThan(60);
    }
  });

  it("speaks English and French and names every slip", () => {
    for (const tier of [1, 2, 3]) {
      for (let seed = 1; seed <= 12; seed++) {
        const { q } = roll(tier, seed);
        const tags = q["misconception"] as Record<string, string>;
        expect(Object.keys(tags).length).toBe((q["optionIds"] as string[]).length - 1);
        for (const lang of ["en", "fr"] as const) {
          const shown = JSON.stringify(activity.toPresentation!(q, lang).presentation);
          expect(shown).not.toMatch(/undefined|§/);
        }
      }
    }
  });
});
