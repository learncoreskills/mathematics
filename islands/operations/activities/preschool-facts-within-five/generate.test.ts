import { runConformance } from "@learncoreskills/activity-kit";
import { describe, expect, it } from "vitest";

import { checkOutcome } from "../../../../shared/world-games/defineGame";
import activity from "./index";

interface Payload {
  cards: { text: string; shells: number[] }[];
  crates: string[];
}

/** The two numbers, the sign and the answer of "3", "2 + 1" or "4 − 1". */
function read(label: string): { a: number; b: number; sign: string; value: number } {
  const [a = "", sign = "+", b = "0"] = label.split(" ");
  const value = sign === "+" ? Number(a) + Number(b) : Number(a) - Number(b);
  return { a: Number(a), b: Number(b), sign, value };
}

describe("preschool-facts-within-five", () => {
  it("passes conformance", () => {
    expect(runConformance(activity, { folderName: "preschool-facts-within-five" }).failures).toEqual([]);
  });

  it("has exactly one right crate for every card, with facts within 5", () => {
    for (const tier of [1, 2, 3]) {
      const answers = new Set<number>();
      const signs = new Set<string>();
      for (let seed = 1; seed <= 500; seed++) {
        const q = activity.generateQuestion(tier, seed);
        const { cards, crates } = q["payload"] as Payload;
        expect(cards).toHaveLength(tier === 1 ? 4 : tier === 2 ? 5 : 6);
        const worth = crates.map((c) => read(c).value);
        expect(new Set(worth).size).toBe(crates.length);
        if (tier < 3) expect(crates).toEqual(["0", "1", "2", "3", "4", "5"]);
        else expect(crates).toHaveLength(3);
        expect(new Set(cards.map((c) => c.text)).size).toBe(cards.length);

        const facts = cards.map((c) => read(c.text));
        const homes = facts.map((f, i) => {
          expect(Math.max(f.a, f.b, f.value)).toBeLessThanOrEqual(5);
          expect(f.value).toBeGreaterThanOrEqual(0);
          // The shells act out the whole fact: both numbers, so joining or crossing out them gives the answer.
          expect(cards[i]!.shells).toEqual(tier === 1 ? [f.a, f.b] : []);
          if (tier === 1) expect(f.a).toBeGreaterThan(0);
          answers.add(f.value);
          signs.add(f.sign);
          expect(worth).toContain(f.value);
          return worth.indexOf(f.value);
        });
        expect(new Set(facts.map((f) => f.sign)).size).toBe(2);
        if (tier < 3) expect(new Set(homes).size).toBeGreaterThanOrEqual(3);
        else {
          expect(new Set(homes).size).toBeGreaterThanOrEqual(2);
          // No card is a copy or a turned-round copy of a crate.
          const shape = (f: ReturnType<typeof read>): string => `${f.sign}${[f.a, f.b].sort().join("")}`;
          const shapes = new Set(crates.map((c) => shape(read(c))));
          for (const f of facts) expect(shapes.has(shape(f))).toBe(false);
        }
        if (tier === 2) expect(new Set(homes).size).toBeLessThan(cards.length);

        const right = homes.join(" ");
        expect(q.correctId).toBe(right);
        expect(checkOutcome(q, right)).toEqual({ correct: true });
        homes.forEach((home, i) => {
          crates.forEach((_, k) => {
            if (k === home) return;
            const out = checkOutcome(q, `${String(i)}:${String(k)}`);
            expect(out.correct).toBe(false);
            expect(out.misconception).toBeDefined();
          });
        });
      }
      expect([...answers].sort()).toEqual([0, 1, 2, 3, 4, 5]);
      expect([...signs].sort()).toEqual(["+", "−"]);
    }
  });

  it("speaks English and French and rolls new facts for new seeds", () => {
    for (const tier of [1, 2, 3]) {
      const shown = new Set<string>();
      for (let seed = 1; seed <= 20; seed++) {
        const q = activity.generateQuestion(tier, seed);
        for (const lang of ["en", "fr"] as const) {
          const out = JSON.stringify(activity.toPresentation!(q, lang).presentation);
          expect(out).not.toMatch(/undefined|§|fc\.|q\.factcrates/);
          if (lang === "en") shown.add(out);
        }
      }
      expect(shown.size).toBeGreaterThan(1);
    }
  });
});
