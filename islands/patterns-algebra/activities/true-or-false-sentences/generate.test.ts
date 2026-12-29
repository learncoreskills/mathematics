import { runConformance } from "@learncoreskills/activity-kit";
import { describe, expect, it } from "vitest";

import { holds, sideValue, type FibCard } from "../../../../shared/world-games/fib.js";
import activity from "./index";

const TIERS = [1, 2, 3];
const roll = (tier: number, seed: number) => {
  const q = activity.generateQuestion(tier, seed);
  const { cards } = q["payload"] as { cards: FibCard[] };
  const [at, answer] = (q.correctId ?? "").split(":").map(Number) as [number, number];
  return { q, cards, at, answer };
};
const withNumber = (card: FibCard, n: number): string[] => card.tokens.map((t, i) => (i === card.fix ? String(n) : t));

describe("true-or-false-sentences", () => {
  it("passes conformance", () => {
    expect(runConformance(activity, { folderName: "true-or-false-sentences" }).failures).toEqual([]);
  });

  it("has exactly one false sentence, and only one number fixes it", () => {
    for (const tier of TIERS) {
      const max = tier === 1 ? 10 : 20;
      for (let seed = 1; seed <= 600; seed++) {
        const { cards, at, answer } = roll(tier, seed);
        expect(cards).toHaveLength(4);
        expect(cards.map((c) => holds(c.tokens))).toEqual(cards.map((_, i) => i !== at));
        const fixes = Array.from({ length: max + 1 }, (_, n) => n).filter((n) => holds(withNumber(cards[at]!, n)));
        expect(fixes, cards[at]!.tokens.join(" ")).toEqual([answer]);
        expect(new Set(cards.map((c) => c.tokens.join(" "))).size).toBe(4);
      }
    }
  });

  it("puts the fib in every place, with true and false in every sentence form", () => {
    for (const tier of TIERS) {
      const places = new Set<number>();
      const falseForms = new Set<string>();
      const forms = new Set<string>();
      for (let seed = 1; seed <= 600; seed++) {
        const { cards, at } = roll(tier, seed);
        const form = (c: FibCard) => c.tokens.join(" ").replace(/\d+/g, "n");
        places.add(at);
        falseForms.add(form(cards[at]!));
        for (const c of cards) forms.add(form(c));
      }
      expect(places.size).toBe(4);
      expect([...falseForms].sort()).toEqual([...forms].sort());
      expect(forms.size).toBe(tier === 1 ? 5 : tier === 2 ? 5 : 4);
    }
  });

  it("keeps sentences within the grade and grows harder by tier", () => {
    for (const tier of TIERS) {
      for (let seed = 1; seed <= 600; seed++) {
        const { cards } = roll(tier, seed);
        const twoSided = cards.filter((c) => c.tokens.length === 7).length;
        expect(twoSided).toBe(tier === 1 ? 0 : tier === 2 ? 2 : 4);
        for (const c of cards) for (const t of c.tokens.filter((x) => /\d/.test(x))) expect(Number(t)).toBeLessThanOrEqual(tier === 1 ? 10 : 20);
      }
    }
  });

  it("never makes a side add up past the range, in the false sentence too", () => {
    for (const tier of TIERS) {
      for (let seed = 1; seed <= 3000; seed++) {
        for (const { tokens } of roll(tier, seed).cards) {
          const eq = tokens.indexOf("=");
          for (const side of [tokens.slice(0, eq), tokens.slice(eq + 1)]) {
            expect(sideValue(side), tokens.join(" ")).toBeLessThanOrEqual(tier === 1 ? 10 : 20);
          }
        }
      }
    }
  });

  it("still asks the 'answer comes next' trap at tier 2", () => {
    const trapped = Array.from({ length: 600 }, (_, i) => roll(2, i + 1)).filter(({ cards, at }) => {
      const t = cards[at]!.tokens;
      return t.length === 7 && Number(t[4]) === sideValue(t.slice(0, 3));
    });
    expect(trapped.length).toBeGreaterThan(50);
  });

  it("accepts only the right sentence with the right number, and names every slip", () => {
    for (const tier of TIERS) {
      for (let seed = 1; seed <= 20; seed++) {
        const { q, at } = roll(tier, seed);
        const tags = q["misconception"] as Record<string, string>;
        for (const id of q["optionIds"] as string[]) {
          expect(activity.validateAnswer(q, id).correct).toBe(id === q.correctId);
          if (id !== q.correctId) expect(tags[id] === "true-one").toBe(!id.startsWith(`${at}:`));
        }
      }
    }
  });

  it("speaks English and French", () => {
    for (let seed = 1; seed <= 30; seed++) {
      const q = activity.generateQuestion(2, seed);
      for (const lang of ["en", "fr"] as const) {
        const shown = JSON.stringify(activity.toPresentation!(q, lang).presentation);
        expect(shown).not.toMatch(/undefined|§|\{who\}/);
      }
    }
  });
});
