import { describe, expect, it } from "vitest";

import { generatePowersOfTenQuestion } from "../src/generate.js";

const SEEDS = Array.from({ length: 1000 }, (_, i) => i);
const SAMPLE_SEEDS = Array.from({ length: 200 }, (_, i) => i * 7 + 1);

describe("determinism", () => {
  it.each([1, 2, 3, 4, 5] as const)("grade %i: same (grade, seed) returns a deep-equal question", (grade) => {
    const a = generatePowersOfTenQuestion(grade, 12345);
    const b = generatePowersOfTenQuestion(grade, 12345);
    expect(a).toEqual(b);
  });
});

describe("invalid grade", () => {
  it.each([0, 6, 2.5, NaN])("throws for grade %s", (grade) => {
    expect(() => generatePowersOfTenQuestion(grade, 1)).toThrow(/invalid grade/);
  });
});

describe("magnitude per grade", () => {
  it("grade 1 only ever uses magnitude 1", () => {
    const magnitudes = new Set(SAMPLE_SEEDS.map((seed) => generatePowersOfTenQuestion(1, seed).magnitude));
    expect(magnitudes).toEqual(new Set([1]));
  });

  it("grade 4 only ever uses magnitude 1000", () => {
    const magnitudes = new Set(SAMPLE_SEEDS.map((seed) => generatePowersOfTenQuestion(4, seed).magnitude));
    expect(magnitudes).toEqual(new Set([1000]));
  });

  it("grade 5 uses all four magnitudes across a large sample", () => {
    const magnitudes = new Set(SAMPLE_SEEDS.map((seed) => generatePowersOfTenQuestion(5, seed).magnitude));
    expect(magnitudes).toEqual(new Set([1, 10, 100, 1000]));
  });

  it("grade 4 uses a strictly larger magnitude than grade 1 ever does", () => {
    const grade1Magnitudes = new Set(SAMPLE_SEEDS.map((seed) => generatePowersOfTenQuestion(1, seed).magnitude));
    const grade4Magnitudes = new Set(SAMPLE_SEEDS.map((seed) => generatePowersOfTenQuestion(4, seed).magnitude));
    expect(Math.max(...grade4Magnitudes)).toBeGreaterThan(Math.max(...grade1Magnitudes));
  });
});

describe("id prefix", () => {
  it.each([1, 2, 3, 4, 5] as const)("grade %i: id starts with place-value-powers-of-ten-", (grade) => {
    for (const seed of SEEDS) {
      const q = generatePowersOfTenQuestion(grade, seed);
      expect(q.id.startsWith("place-value-powers-of-ten-")).toBe(true);
    }
  });
});

describe("subtraction never goes negative", () => {
  it.each([1, 2, 3, 4, 5] as const)("grade %i: N >= magnitude always holds, correctAnswer never negative", (grade) => {
    for (const seed of SEEDS) {
      const q = generatePowersOfTenQuestion(grade, seed);
      expect(q.operand).toBeGreaterThanOrEqual(q.magnitude);
      if (q.operator === "-") {
        expect(q.correctAnswer).toBeGreaterThanOrEqual(0);
      }
    }
  });
});

describe("equation and correctAnswer exactness", () => {
  it.each([1, 2, 3, 4, 5] as const)("grade %i: equation and correctAnswer match the real arithmetic", (grade) => {
    for (const seed of SEEDS) {
      const q = generatePowersOfTenQuestion(grade, seed);
      expect(q.equation).toBe(`${q.operand} ${q.operator} ${q.magnitude}`);
      const expected = q.operator === "+" ? q.operand + q.magnitude : q.operand - q.magnitude;
      expect(q.correctAnswer).toBe(expected);
    }
  });
});

describe("grade ranges", () => {
  it("grade 1: N in [1, 99]", () => {
    for (const seed of SEEDS) {
      const q = generatePowersOfTenQuestion(1, seed);
      expect(q.operand).toBeGreaterThanOrEqual(1);
      expect(q.operand).toBeLessThanOrEqual(99);
    }
  });

  it("grade 2: N in [10, 999]", () => {
    for (const seed of SEEDS) {
      const q = generatePowersOfTenQuestion(2, seed);
      expect(q.operand).toBeGreaterThanOrEqual(10);
      expect(q.operand).toBeLessThanOrEqual(999);
    }
  });

  it("grade 3: N in [100, 9999]", () => {
    for (const seed of SEEDS) {
      const q = generatePowersOfTenQuestion(3, seed);
      expect(q.operand).toBeGreaterThanOrEqual(100);
      expect(q.operand).toBeLessThanOrEqual(9999);
    }
  });

  it("grade 4: N in [1000, 99999]", () => {
    for (const seed of SEEDS) {
      const q = generatePowersOfTenQuestion(4, seed);
      expect(q.operand).toBeGreaterThanOrEqual(1000);
      expect(q.operand).toBeLessThanOrEqual(99999);
    }
  });

  it("grade 5: N in [magnitude, 999999]", () => {
    for (const seed of SEEDS) {
      const q = generatePowersOfTenQuestion(5, seed);
      expect(q.operand).toBeGreaterThanOrEqual(q.magnitude);
      expect(q.operand).toBeLessThanOrEqual(999999);
    }
  });
});
