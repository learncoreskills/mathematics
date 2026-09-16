import { describe, expect, it } from "vitest";

import { generateRomanNumeralsQuestion, pickNearbyNumbers, toRoman } from "../src/generate.js";

describe("toRoman", () => {
  it.each([
    [1, "I"],
    [4, "IV"],
    [9, "IX"],
    [14, "XIV"],
    [40, "XL"],
    [50, "L"],
    [90, "XC"],
    [100, "C"],
    [400, "CD"],
    [500, "D"],
    [900, "CM"],
    [1000, "M"],
  ])("toRoman(%i) === %s", (n, expected) => {
    expect(toRoman(n)).toBe(expected);
  });
});

describe("generateRomanNumeralsQuestion — determinism (rule 1)", () => {
  it.each([1, 2, 3, 4, 5] as const)(
    "grade %i: same (grade, seed) returns a deep-equal question",
    (grade) => {
      for (let seed = 0; seed < 30; seed++) {
        const a = generateRomanNumeralsQuestion(grade, seed);
        const b = generateRomanNumeralsQuestion(grade, seed);
        expect(a).toEqual(b);
      }
    },
  );
});

describe("generateRomanNumeralsQuestion — invalid grade (rule 2)", () => {
  it.each([0, 6, 2.5, NaN])("throws for grade %s", (grade) => {
    expect(() => generateRomanNumeralsQuestion(grade, 1)).toThrow(/invalid grade/);
  });
});

describe("generateRomanNumeralsQuestion — grade ramp and direction (rule 3)", () => {
  it("grades 1-3 are always 'read'", () => {
    for (let grade = 1; grade <= 3; grade++) {
      for (let seed = 0; seed < 100; seed++) {
        expect(generateRomanNumeralsQuestion(grade, seed).direction).toBe("read");
      }
    }
  });

  it("grades 4-5 use both 'read' and 'write' across many seeds", () => {
    for (const grade of [4, 5] as const) {
      const directions = new Set<string>();
      for (let seed = 0; seed < 300; seed++) {
        directions.add(generateRomanNumeralsQuestion(grade, seed).direction);
      }
      expect(directions.has("read")).toBe(true);
      expect(directions.has("write")).toBe(true);
    }
  });

  it("grade 5 uses numbers outside grade 1's [1,10] range across many seeds", () => {
    const values: number[] = [];
    for (let seed = 0; seed < 300; seed++) {
      const q = generateRomanNumeralsQuestion(5, seed);
      if (q.direction === "read") {
        const correct = q.options.find((o) => o.id === q.correctOptionId)!;
        values.push(Number(correct.label));
      } else {
        values.push(Number(q.prompt.match(/represents (\d+)/)![1]));
      }
    }
    expect(values.some((n) => n > 10)).toBe(true);
  });
});

describe("generateRomanNumeralsQuestion — ids (rule 5)", () => {
  it("every id starts with number-sense-roman-numerals-", () => {
    for (let grade = 1; grade <= 5; grade++) {
      for (let seed = 0; seed < 20; seed++) {
        const q = generateRomanNumeralsQuestion(grade, seed);
        expect(q.id.startsWith("number-sense-roman-numerals-")).toBe(true);
      }
    }
  });
});

describe("generateRomanNumeralsQuestion — options are well-formed and genuinely correct (rule 6)", () => {
  it("has exactly 4 distinct-label options, exactly one correct, and it's genuinely right", () => {
    for (let grade = 1; grade <= 5; grade++) {
      for (let seed = 0; seed < 100; seed++) {
        const q = generateRomanNumeralsQuestion(grade, seed);

        expect(q.options).toHaveLength(4);
        expect(new Set(q.options.map((o) => o.label)).size).toBe(4);
        expect(new Set(q.options.map((o) => o.id))).toEqual(
          new Set(["opt-0", "opt-1", "opt-2", "opt-3"]),
        );

        const matching = q.options.filter((o) => o.id === q.correctOptionId);
        expect(matching).toHaveLength(1);
        const correctLabel = matching[0]!.label;

        if (q.direction === "read") {
          const numeral = q.prompt.match(/Roman numeral (\S+) represent/)![1]!;
          // The correct option's numeric label really equals N.
          expect(toRoman(Number(correctLabel))).toBe(numeral);
        } else {
          const n = Number(q.prompt.match(/represents (\d+)/)![1]);
          // toRoman of the correct option's numeral label really equals N.
          expect(toRoman(n)).toBe(correctLabel);
        }
      }
    }
  });
});

describe("pickNearbyNumbers", () => {
  it("prefers offset-based candidates within range", () => {
    const result = pickNearbyNumbers(5, 1, 20, 3);
    expect(result).toHaveLength(3);
    expect(result).not.toContain(5);
    for (const n of result) {
      expect(n).toBeGreaterThanOrEqual(1);
      expect(n).toBeLessThanOrEqual(20);
    }
  });

  it("falls back to scanning [min, max] when offset-based candidates run out", () => {
    // Requesting more distractors than the offset list (±1,2,3,5,7,10) can supply within this
    // tiny range forces the fallback scan to run through every value in [min, max], including
    // `n` itself (exercising both branches of the fallback's `!== n` guard).
    const result = pickNearbyNumbers(1, 1, 5, 5);
    expect(result).not.toContain(1);
    expect(result.sort((a, b) => a - b)).toEqual([2, 3, 4, 5]);
  });
});
