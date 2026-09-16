import { describe, expect, it } from "vitest";

import { generateCountingQuantitiesQuestion } from "../src/generate.js";

describe("generateCountingQuantitiesQuestion", () => {
  it("is deterministic for the same (grade, seed)", () => {
    for (let seed = 0; seed < 50; seed++) {
      const a = generateCountingQuantitiesQuestion(1, seed);
      const b = generateCountingQuantitiesQuestion(1, seed);
      expect(a).toEqual(b);
    }
  });

  it("throws for any grade other than 1", () => {
    expect(() => generateCountingQuantitiesQuestion(0, 1)).toThrow();
    expect(() => generateCountingQuantitiesQuestion(2, 1)).toThrow();
    expect(() => generateCountingQuantitiesQuestion(1.5, 1)).toThrow();
  });

  it("ids are prefixed baseline-counting-quantities-", () => {
    for (let seed = 0; seed < 20; seed++) {
      const question = generateCountingQuantitiesQuestion(1, seed);
      expect(question.id.startsWith("baseline-counting-quantities-")).toBe(true);
    }
  });

  it("produces all four question kinds across a range of seeds", () => {
    const kinds = new Set<string>();
    for (let seed = 0; seed < 50; seed++) {
      kinds.add(generateCountingQuantitiesQuestion(1, seed).kind);
    }
    expect(kinds).toEqual(new Set(["counting", "subitizing", "digit", "compare-groups"]));
  });

  it("counting questions count within 1..20", () => {
    for (let seed = 0; seed < 200; seed++) {
      const q = generateCountingQuantitiesQuestion(1, seed);
      if (q.kind === "counting") {
        expect(q.count).toBeGreaterThanOrEqual(1);
        expect(q.count).toBeLessThanOrEqual(20);
        expect(q.correctAnswer).toBe(q.count);
      }
    }
  });

  it("subitizing questions count within 1..5", () => {
    for (let seed = 0; seed < 200; seed++) {
      const q = generateCountingQuantitiesQuestion(1, seed);
      if (q.kind === "subitizing") {
        expect(q.count).toBeGreaterThanOrEqual(1);
        expect(q.count).toBeLessThanOrEqual(5);
        expect(q.correctAnswer).toBe(q.count);
      }
    }
  });

  it("digit questions offer exactly 4 unique options, including the correct one", () => {
    for (let seed = 0; seed < 200; seed++) {
      const q = generateCountingQuantitiesQuestion(1, seed);
      if (q.kind === "digit") {
        expect(q.options).toHaveLength(4);
        expect(new Set(q.options.map((o) => o.id)).size).toBe(4);
        expect(q.options.map((o) => o.id)).toContain(q.correctOptionId);
        expect(q.correctOptionId).toBe(`digit-${q.count}`);
      }
    }
  });

  it("compare-groups questions always have a distinct left/right count and a matching correct option", () => {
    for (let seed = 0; seed < 200; seed++) {
      const q = generateCountingQuantitiesQuestion(1, seed);
      if (q.kind === "compare-groups") {
        expect(q.leftCount).not.toBe(q.rightCount);
        const expected = q.leftCount > q.rightCount ? "left" : "right";
        expect(q.correctOptionId).toBe(expected);
      }
    }
  });
});
