import { describe, expect, it } from "vitest";

import { generateSubtractionQuestion } from "../src/generate.js";

const SEEDS = Array.from({ length: 1000 }, (_, i) => i);

describe("Grade 1 — single-digit - single-digit, no borrowing", () => {
  it("never produces a minuend above 9, and both subtrahend/difference are single-digit", () => {
    for (const seed of SEEDS) {
      const q = generateSubtractionQuestion(1, seed);
      expect(q.correctDifference).toBeGreaterThanOrEqual(0);
      expect(q.correctDifference).toBeLessThanOrEqual(9);
      expect(q.subtrahend).toBeGreaterThanOrEqual(0);
      expect(q.subtrahend).toBeLessThanOrEqual(9);
      expect(q.minuend).toBeLessThanOrEqual(9);
      expect(q.minuend).toBe(q.subtrahend + q.correctDifference);
    }
  });
});

describe("Grade 2 — single-digit - single-digit, with borrowing", () => {
  it("always borrows (minuend >= 10) with subtrahend/difference single-digit", () => {
    for (const seed of SEEDS) {
      const q = generateSubtractionQuestion(2, seed);
      expect(q.correctDifference).toBeLessThanOrEqual(9);
      expect(q.subtrahend).toBeLessThanOrEqual(9);
      expect(q.minuend).toBeGreaterThanOrEqual(10);
    }
  });
});

describe("Grade 3 — two-digit - one-digit, no borrowing", () => {
  it("never borrows in the ones place", () => {
    for (const seed of SEEDS) {
      const q = generateSubtractionQuestion(3, seed);
      expect(q.correctDifference).toBeGreaterThanOrEqual(10);
      expect(q.correctDifference).toBeLessThanOrEqual(99);
      expect(q.subtrahend).toBeGreaterThanOrEqual(0);
      expect(q.subtrahend).toBeLessThanOrEqual(9);
      const onesDiff = q.correctDifference % 10;
      expect(onesDiff + q.subtrahend).toBeLessThanOrEqual(9);
    }
  });
});

describe("Grade 4 — two-digit - two-digit, with borrowing", () => {
  it("always borrows in the ones place, both correctDifference and subtrahend two-digit", () => {
    for (const seed of SEEDS) {
      const q = generateSubtractionQuestion(4, seed);
      expect(q.correctDifference).toBeGreaterThanOrEqual(10);
      expect(q.correctDifference).toBeLessThanOrEqual(99);
      expect(q.subtrahend).toBeGreaterThanOrEqual(10);
      expect(q.subtrahend).toBeLessThanOrEqual(99);
      expect((q.correctDifference % 10) + (q.subtrahend % 10)).toBeGreaterThanOrEqual(10);
    }
  });
});

describe("Grade 5 — three-digit - two/three-digit, with borrowing", () => {
  it("always borrows in the ones place, correctDifference three-digit, subtrahend two- or three-digit", () => {
    for (const seed of SEEDS) {
      const q = generateSubtractionQuestion(5, seed);
      expect(q.correctDifference).toBeGreaterThanOrEqual(100);
      expect(q.correctDifference).toBeLessThanOrEqual(999);
      expect(q.subtrahend).toBeGreaterThanOrEqual(10);
      expect(q.subtrahend).toBeLessThanOrEqual(999);
      expect((q.correctDifference % 10) + (q.subtrahend % 10)).toBeGreaterThanOrEqual(10);
    }
  });

  it("produces both two-digit and three-digit subtrahend across many seeds", () => {
    const lengths = new Set(
      SEEDS.map((seed) => String(generateSubtractionQuestion(5, seed).subtrahend).length),
    );
    expect(lengths.has(2)).toBe(true);
    expect(lengths.has(3)).toBe(true);
  });
});

describe("determinism", () => {
  it.each([1, 2, 3, 4, 5] as const)("grade %i: same (grade, seed) returns a deep-equal question", (grade) => {
    const a = generateSubtractionQuestion(grade, 12345);
    const b = generateSubtractionQuestion(grade, 12345);
    expect(a).toEqual(b);
  });
});

describe("invalid grade", () => {
  it.each([0, 6, 2.5])("throws for grade %s", (grade) => {
    expect(() => generateSubtractionQuestion(grade, 1)).toThrow(/invalid grade/);
  });
});

describe("negative-difference edge case (all grades)", () => {
  it.each([1, 2, 3, 4, 5] as const)(
    "grade %i: correctDifference is never negative, and minuend === subtrahend + correctDifference",
    (grade) => {
      for (const seed of SEEDS) {
        const q = generateSubtractionQuestion(grade, seed);
        expect(q.correctDifference).toBeGreaterThanOrEqual(0);
        expect(q.minuend).toBe(q.subtrahend + q.correctDifference);
      }
    },
  );
});
