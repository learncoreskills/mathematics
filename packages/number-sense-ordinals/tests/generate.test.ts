import { describe, expect, it } from "vitest";

import { fillDistractorNumbers, generateOrdinalsQuestion } from "../src/generate.js";
import { ordinalWord } from "../src/ordinal.js";
import type { OrdinalsQuestion } from "../src/types.js";

const MAX_BY_GRADE: Record<number, number> = { 1: 5, 2: 10, 3: 20, 4: 50, 5: 100 };

/**
 * Recovers the underlying cardinal number N from a generated question's correct option label.
 * For "number-to-word" the label is an ordinal word like "5th" (parseInt reads the leading
 * digits); for "word-to-number" the label is already the number as a string.
 */
function correctNumber(question: OrdinalsQuestion): number {
  const correct = question.options.find((o) => o.id === question.correctOptionId)!;
  return Number.parseInt(correct.label, 10);
}

describe("ordinalWord", () => {
  it.each([
    [1, "1st"],
    [2, "2nd"],
    [3, "3rd"],
    [4, "4th"],
    [11, "11th"],
    [12, "12th"],
    [13, "13th"],
    [21, "21st"],
    [22, "22nd"],
    [23, "23rd"],
    [100, "100th"],
  ] as const)("ordinalWord(%i) === %s", (n, expected) => {
    expect(ordinalWord(n)).toBe(expected);
  });
});

describe("determinism", () => {
  it.each([1, 2, 3, 4, 5] as const)(
    "grade %i: same (grade, seed) returns a deep-equal question",
    (grade) => {
      const a = generateOrdinalsQuestion(grade, 12345);
      const b = generateOrdinalsQuestion(grade, 12345);
      expect(a).toEqual(b);
    },
  );
});

describe("invalid grade", () => {
  it.each([0, 6, 2.5, Number.NaN])("throws for grade %s", (grade) => {
    expect(() => generateOrdinalsQuestion(grade, 1)).toThrow(/invalid grade/);
  });
});

describe("cardinal number range respects the grade's max", () => {
  it.each([1, 2, 3, 4, 5] as const)("grade %i: correct number stays within [1, max]", (grade) => {
    for (let seed = 0; seed < 200; seed++) {
      const question = generateOrdinalsQuestion(grade, seed);
      const n = correctNumber(question);
      expect(n).toBeGreaterThanOrEqual(1);
      expect(n).toBeLessThanOrEqual(MAX_BY_GRADE[grade]!);
    }
  });
});

describe("grade ramp is real", () => {
  it("grade 5 reaches numbers outside grade 1's range across many samples", () => {
    const grade1Numbers = Array.from({ length: 200 }, (_, i) =>
      correctNumber(generateOrdinalsQuestion(1, i)),
    );
    const grade5Numbers = Array.from({ length: 200 }, (_, i) =>
      correctNumber(generateOrdinalsQuestion(5, i + 10_000)),
    );

    expect(Math.max(...grade1Numbers)).toBeLessThanOrEqual(5);
    expect(grade5Numbers.some((n) => n > 5)).toBe(true);
  });
});

describe("question kinds", () => {
  it("produces both 'number-to-word' and 'word-to-number' across many seeds", () => {
    const kinds = new Set(
      Array.from({ length: 200 }, (_, i) => generateOrdinalsQuestion(3, i).kind),
    );
    expect(kinds.has("number-to-word")).toBe(true);
    expect(kinds.has("word-to-number")).toBe(true);
  });
});

describe("question shape", () => {
  it("id is always prefixed 'number-sense-ordinals-'", () => {
    for (const grade of [1, 2, 3, 4, 5] as const) {
      for (let seed = 0; seed < 50; seed++) {
        const question = generateOrdinalsQuestion(grade, seed);
        expect(question.id.startsWith("number-sense-ordinals-")).toBe(true);
      }
    }
  });

  it("has exactly 4 options with distinct labels and exactly one correctOptionId match", () => {
    for (const grade of [1, 2, 3, 4, 5] as const) {
      for (let seed = 0; seed < 200; seed++) {
        const question = generateOrdinalsQuestion(grade, seed);
        expect(question.options).toHaveLength(4);

        const labels = new Set(question.options.map((o) => o.label));
        expect(labels.size).toBe(4);

        const matches = question.options.filter((o) => o.id === question.correctOptionId);
        expect(matches).toHaveLength(1);
      }
    }
  });
});

describe("fillDistractorNumbers", () => {
  it("uses preferred candidates first, in order, skipping excluded/duplicate values", () => {
    const result = fillDistractorNumbers([2, 4, 3], new Set([1]), 5, 3);
    expect(result).toEqual([2, 4, 3]);
  });

  it("falls back to scanning [1, max] when preferred candidates run out", () => {
    // No preferred candidates at all — every distractor must come from the fallback scan.
    const result = fillDistractorNumbers([], new Set([1]), 4, 3);
    expect(result).toEqual([2, 3, 4]);
  });

  it("mixes preferred and fallback candidates, skipping excluded and duplicate values", () => {
    const result = fillDistractorNumbers([2], new Set([1, 3]), 5, 3);
    // Preferred [2] taken first, then fallback scan 1..5 skipping 1 (excluded), 2 (already used), 3 (excluded).
    expect(result).toEqual([2, 4, 5]);
  });
});
