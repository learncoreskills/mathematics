import { describe, expect, it } from "vitest";

import { generateConcreteArithmeticQuestion } from "../src/generate.js";

describe("generateConcreteArithmeticQuestion", () => {
  it("is deterministic for the same (grade, seed)", () => {
    for (let seed = 0; seed < 50; seed++) {
      const a = generateConcreteArithmeticQuestion(1, seed);
      const b = generateConcreteArithmeticQuestion(1, seed);
      expect(a).toEqual(b);
    }
  });

  it("throws for any grade other than 1", () => {
    expect(() => generateConcreteArithmeticQuestion(0, 1)).toThrow();
    expect(() => generateConcreteArithmeticQuestion(2, 1)).toThrow();
  });

  it("ids are prefixed baseline-concrete-addition-subtraction-", () => {
    for (let seed = 0; seed < 20; seed++) {
      const question = generateConcreteArithmeticQuestion(1, seed);
      expect(question.id.startsWith("baseline-concrete-addition-subtraction-")).toBe(true);
    }
  });

  it("produces both addition and subtraction across a range of seeds", () => {
    const operators = new Set<string>();
    for (let seed = 0; seed < 50; seed++) {
      operators.add(generateConcreteArithmeticQuestion(1, seed).operator);
    }
    expect(operators).toEqual(new Set(["+", "-"]));
  });

  it("addition sums leftCount and rightCount exactly", () => {
    for (let seed = 0; seed < 200; seed++) {
      const q = generateConcreteArithmeticQuestion(1, seed);
      if (q.operator === "+") {
        expect(q.correctAnswer).toBe(q.leftCount + q.rightCount);
        expect(q.leftCount).toBeGreaterThanOrEqual(1);
        expect(q.rightCount).toBeGreaterThanOrEqual(1);
      }
    }
  });

  it("subtraction never goes negative (rightCount <= leftCount)", () => {
    for (let seed = 0; seed < 200; seed++) {
      const q = generateConcreteArithmeticQuestion(1, seed);
      if (q.operator === "-") {
        expect(q.rightCount).toBeLessThanOrEqual(q.leftCount);
        expect(q.correctAnswer).toBe(q.leftCount - q.rightCount);
        expect(q.correctAnswer).toBeGreaterThanOrEqual(0);
      }
    }
  });
});
