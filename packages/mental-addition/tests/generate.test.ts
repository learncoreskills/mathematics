import { describe, expect, it } from "vitest";

import { generateAdditionQuestion } from "../src/generate.js";

const SEEDS = Array.from({ length: 1000 }, (_, i) => i);

describe("Grade 1 — single-digit + single-digit, no carrying", () => {
  it("never produces a sum above 9, and both operands are single-digit", () => {
    for (const seed of SEEDS) {
      const q = generateAdditionQuestion(1, seed);
      expect(q.operandA).toBeGreaterThanOrEqual(0);
      expect(q.operandA).toBeLessThanOrEqual(9);
      expect(q.operandB).toBeGreaterThanOrEqual(0);
      expect(q.operandB).toBeLessThanOrEqual(9);
      expect(q.correctSum).toBeLessThanOrEqual(9);
      expect(q.correctSum).not.toBe(10);
    }
  });
});

describe("Grade 2 — single-digit + single-digit, with carrying", () => {
  it("always carries (sum >= 10) with both operands single-digit", () => {
    for (const seed of SEEDS) {
      const q = generateAdditionQuestion(2, seed);
      expect(q.operandA).toBeLessThanOrEqual(9);
      expect(q.operandB).toBeLessThanOrEqual(9);
      expect(q.correctSum).toBeGreaterThanOrEqual(10);
    }
  });
});

describe("Grade 3 — two-digit + one-digit, no carrying", () => {
  it("never carries in the ones place", () => {
    for (const seed of SEEDS) {
      const q = generateAdditionQuestion(3, seed);
      expect(q.operandA).toBeGreaterThanOrEqual(10);
      expect(q.operandA).toBeLessThanOrEqual(99);
      expect(q.operandB).toBeGreaterThanOrEqual(0);
      expect(q.operandB).toBeLessThanOrEqual(9);
      const onesA = q.operandA % 10;
      expect(onesA + q.operandB).toBeLessThanOrEqual(9);
    }
  });
});

describe("Grade 4 — two-digit + two-digit, with carrying", () => {
  it("always carries in the ones place, both operands two-digit", () => {
    for (const seed of SEEDS) {
      const q = generateAdditionQuestion(4, seed);
      expect(q.operandA).toBeGreaterThanOrEqual(10);
      expect(q.operandA).toBeLessThanOrEqual(99);
      expect(q.operandB).toBeGreaterThanOrEqual(10);
      expect(q.operandB).toBeLessThanOrEqual(99);
      expect((q.operandA % 10) + (q.operandB % 10)).toBeGreaterThanOrEqual(10);
    }
  });
});

describe("Grade 5 — three-digit + two/three-digit, with carrying", () => {
  it("always carries in the ones place, operandA three-digit, operandB two- or three-digit", () => {
    for (const seed of SEEDS) {
      const q = generateAdditionQuestion(5, seed);
      expect(q.operandA).toBeGreaterThanOrEqual(100);
      expect(q.operandA).toBeLessThanOrEqual(999);
      expect(q.operandB).toBeGreaterThanOrEqual(10);
      expect(q.operandB).toBeLessThanOrEqual(999);
      expect((q.operandA % 10) + (q.operandB % 10)).toBeGreaterThanOrEqual(10);
    }
  });

  it("produces both two-digit and three-digit operandB across many seeds", () => {
    const lengths = new Set(SEEDS.map((seed) => String(generateAdditionQuestion(5, seed).operandB).length));
    expect(lengths.has(2)).toBe(true);
    expect(lengths.has(3)).toBe(true);
  });
});

describe("determinism", () => {
  it.each([1, 2, 3, 4, 5] as const)("grade %i: same (grade, seed) returns a deep-equal question", (grade) => {
    const a = generateAdditionQuestion(grade, 12345);
    const b = generateAdditionQuestion(grade, 12345);
    expect(a).toEqual(b);
  });
});

describe("invalid grade", () => {
  it.each([0, 6, 2.5])("throws for grade %s", (grade) => {
    expect(() => generateAdditionQuestion(grade, 1)).toThrow(/invalid grade/);
  });
});
