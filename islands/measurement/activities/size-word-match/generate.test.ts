import { createRng, runConformance } from "@learncoreskills/activity-kit";
import { describe, expect, it } from "vitest";

import { BIG, LONG, SHORT, SMALL, WORDS, attrOf, describes, wagonsFor, type Thing, type Word } from "../../../../shared/world-games/wordwagons";
import activity from "./index";

/** The truth of a word, read straight from the drawn values. */
function fits(word: Word, a: Thing, b: Thing): boolean {
  const heavy = (t: Thing) => ["rock", "log"].includes(t.kind);
  const table: Record<Word, boolean> = {
    big: a.size === BIG && b.size === SMALL,
    small: a.size === SMALL && b.size === BIG,
    long: a.length === LONG && b.length === SHORT,
    short: a.length === SHORT && b.length === LONG,
    heavy: heavy(a) && !heavy(b),
    light: !heavy(a) && heavy(b),
    full: a.water && !b.water,
    empty: !a.water && b.water,
  };
  return table[word];
}

describe("size-word-match", () => {
  it("gives every word exactly one right thing on its wagon, and uses every word", () => {
    for (const tier of [1, 2, 3]) {
      const seen = new Set<Word>();
      for (let seed = 1; seed <= 300; seed++) {
        const wagons = wagonsFor(createRng(seed), tier);
        expect(wagons).toHaveLength(3);
        for (const { things, words, attrs } of wagons) {
          expect(words).toHaveLength(tier === 3 ? 2 : 1);
          expect(attrs).toHaveLength(tier === 1 ? 1 : 2);
          expect(new Set(words.map(attrOf)).size).toBe(words.length);
          for (const word of words) {
            seen.add(word);
            const [a, b] = things;
            expect([fits(word, a, b), fits(word, b, a)].filter(Boolean)).toHaveLength(1);
            expect(describes(word, a, b)).toBe(fits(word, a, b));
          }
        }
      }
      expect(seen.size).toBe(Object.values(WORDS).flat().length);
    }
  });

  it("puts the right answer on both sides and never on one fixed pattern", () => {
    for (const tier of [1, 2, 3]) {
      const answers = new Set<string>();
      for (let seed = 1; seed <= 1500; seed++) answers.add(activity.generateQuestion(tier, seed).correctId!);
      expect(answers.size).toBe(tier === 3 ? 64 : 8);
    }
  });

  it("passes conformance", () => {
    expect(runConformance(activity, { folderName: "size-word-match" }).failures).toEqual([]);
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
