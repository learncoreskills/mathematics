import { describe, expect, it } from "vitest";

import { generateDirectComparisonQuestion } from "../src/generate.js";

describe("generateDirectComparisonQuestion", () => {
  it("is deterministic for the same (grade, seed)", () => {
    for (let seed = 0; seed < 50; seed++) {
      const a = generateDirectComparisonQuestion(1, seed);
      const b = generateDirectComparisonQuestion(1, seed);
      expect(a).toEqual(b);
    }
  });

  it("throws for any grade other than 1", () => {
    expect(() => generateDirectComparisonQuestion(0, 1)).toThrow();
    expect(() => generateDirectComparisonQuestion(2, 1)).toThrow();
  });

  it("ids are prefixed baseline-direct-comparison-", () => {
    for (let seed = 0; seed < 20; seed++) {
      const question = generateDirectComparisonQuestion(1, seed);
      expect(question.id.startsWith("baseline-direct-comparison-")).toBe(true);
    }
  });

  it("produces all three attributes across a range of seeds", () => {
    const attributes = new Set<string>();
    for (let seed = 0; seed < 50; seed++) {
      attributes.add(generateDirectComparisonQuestion(1, seed).attribute);
    }
    expect(attributes).toEqual(new Set(["length", "weight", "capacity"]));
  });

  it("always offers exactly two distinct, non-empty options with a correct id among them", () => {
    for (let seed = 0; seed < 200; seed++) {
      const q = generateDirectComparisonQuestion(1, seed);
      expect(q.options).toHaveLength(2);
      expect(q.options[0]!.label).not.toBe(q.options[1]!.label);
      expect([q.options[0]!.id, q.options[1]!.id]).toContain(q.correctOptionId);
    }
  });

  it("both correct options ('a' and 'b') occur across a range of seeds", () => {
    const correctIds = new Set<string>();
    for (let seed = 0; seed < 50; seed++) {
      correctIds.add(generateDirectComparisonQuestion(1, seed).correctOptionId);
    }
    expect(correctIds).toEqual(new Set(["a", "b"]));
  });
});
