import { describe, expect, it } from "vitest";

import { generateMultiplicationQuestion } from "../src/generate.js";

const SEEDS = Array.from({ length: 1000 }, (_, i) => i);

describe("Grade 1 — factors 0-2", () => {
  it("both factors always in 0..2", () => {
    for (const seed of SEEDS) {
      const q = generateMultiplicationQuestion(1, seed);
      expect(q.factorA).toBeGreaterThanOrEqual(0);
      expect(q.factorA).toBeLessThanOrEqual(2);
      expect(q.factorB).toBeGreaterThanOrEqual(0);
      expect(q.factorB).toBeLessThanOrEqual(2);
      expect(q.correctProduct).toBe(q.factorA * q.factorB);
    }
  });
});

describe("Grade 2 — factors 0-5", () => {
  it("both factors always in 0..5", () => {
    for (const seed of SEEDS) {
      const q = generateMultiplicationQuestion(2, seed);
      expect(q.factorA).toBeGreaterThanOrEqual(0);
      expect(q.factorA).toBeLessThanOrEqual(5);
      expect(q.factorB).toBeGreaterThanOrEqual(0);
      expect(q.factorB).toBeLessThanOrEqual(5);
    }
  });
});

describe("Grade 3 — factors 0-10 (core times tables)", () => {
  it("both factors always in 0..10", () => {
    for (const seed of SEEDS) {
      const q = generateMultiplicationQuestion(3, seed);
      expect(q.factorA).toBeGreaterThanOrEqual(0);
      expect(q.factorA).toBeLessThanOrEqual(10);
      expect(q.factorB).toBeGreaterThanOrEqual(0);
      expect(q.factorB).toBeLessThanOrEqual(10);
    }
  });
});

describe("Grade 4 — factors 0-12 (extended times tables)", () => {
  it("both factors always in 0..12", () => {
    for (const seed of SEEDS) {
      const q = generateMultiplicationQuestion(4, seed);
      expect(q.factorA).toBeGreaterThanOrEqual(0);
      expect(q.factorA).toBeLessThanOrEqual(12);
      expect(q.factorB).toBeGreaterThanOrEqual(0);
      expect(q.factorB).toBeLessThanOrEqual(12);
    }
  });
});

describe("Grade 5 — two-digit (11-20) x single-digit (0-9)", () => {
  it("factorA always 11..20, factorB always 0..9, product may be up to three digits", () => {
    for (const seed of SEEDS) {
      const q = generateMultiplicationQuestion(5, seed);
      expect(q.factorA).toBeGreaterThanOrEqual(11);
      expect(q.factorA).toBeLessThanOrEqual(20);
      expect(q.factorB).toBeGreaterThanOrEqual(0);
      expect(q.factorB).toBeLessThanOrEqual(9);
      expect(q.correctProduct).toBe(q.factorA * q.factorB);
      expect(q.correctProduct).toBeLessThanOrEqual(180);
    }
  });

  it("produces a three-digit product for at least one seed (e.g. 18x9=162)", () => {
    const products = SEEDS.map((seed) => generateMultiplicationQuestion(5, seed).correctProduct);
    expect(products.some((p) => p >= 100)).toBe(true);
  });
});

describe("determinism", () => {
  it.each([1, 2, 3, 4, 5] as const)("grade %i: same (grade, seed) returns a deep-equal question", (grade) => {
    const a = generateMultiplicationQuestion(grade, 12345);
    const b = generateMultiplicationQuestion(grade, 12345);
    expect(a).toEqual(b);
  });
});

describe("invalid grade", () => {
  it.each([0, 6, 2.5])("throws for grade %s", (grade) => {
    expect(() => generateMultiplicationQuestion(grade, 1)).toThrow(/invalid grade/);
  });
});
