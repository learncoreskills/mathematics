import { describe, expect, it } from "vitest";

import { generateCountingRangeQuestion } from "../src/generate.js";

describe("generateCountingRangeQuestion", () => {
  it("is deterministic for the same (grade, seed)", () => {
    for (let grade = 1; grade <= 4; grade++) {
      for (let seed = 0; seed < 50; seed++) {
        const a = generateCountingRangeQuestion(grade, seed);
        const b = generateCountingRangeQuestion(grade, seed);
        expect(a).toEqual(b);
      }
    }
  });

  it("throws for any grade outside 1..4", () => {
    expect(() => generateCountingRangeQuestion(0, 1)).toThrow(/invalid grade/);
    expect(() => generateCountingRangeQuestion(5, 1)).toThrow(/invalid grade/);
    expect(() => generateCountingRangeQuestion(1.5, 1)).toThrow(/invalid grade/);
    expect(() => generateCountingRangeQuestion(Number.NaN, 1)).toThrow(/invalid grade/);
  });

  it("ids are prefixed number-sense-counting-range-", () => {
    for (let grade = 1; grade <= 4; grade++) {
      for (let seed = 0; seed < 20; seed++) {
        const question = generateCountingRangeQuestion(grade, seed);
        expect(question.id.startsWith("number-sense-counting-range-")).toBe(true);
      }
    }
  });

  it("produces all three question kinds across a range of seeds", () => {
    const kinds = new Set<string>();
    for (let seed = 0; seed < 100; seed++) {
      kinds.add(generateCountingRangeQuestion(1, seed).kind);
    }
    expect(kinds).toEqual(new Set(["next", "previous", "compare"]));
  });

  it("grade 4 produces numbers outside grade 1's range (the ramp is real)", () => {
    const grade1Numbers: number[] = [];
    const grade4Numbers: number[] = [];
    for (let seed = 0; seed < 200; seed++) {
      const q1 = generateCountingRangeQuestion(1, seed);
      grade1Numbers.push(...extractNumbers(q1));
      const q4 = generateCountingRangeQuestion(4, seed);
      grade4Numbers.push(...extractNumbers(q4));
    }
    expect(grade1Numbers.every((n) => n <= 100)).toBe(true);
    expect(grade4Numbers.some((n) => n > 100)).toBe(true);
  });

  it("'next' questions: numericAnswer is N+1, N within [0, max-1]", () => {
    for (let seed = 0; seed < 300; seed++) {
      const q = generateCountingRangeQuestion(1, seed);
      if (q.kind === "next") {
        expect(q.prompt).toMatch(/^What number comes right after \d+\?$/);
        const n = Number(q.prompt.match(/after (\d+)\?/)![1]);
        expect(n).toBeGreaterThanOrEqual(0);
        expect(n).toBeLessThanOrEqual(99);
        expect(q.numericAnswer).toBe(n + 1);
        expect(q.options).toBeUndefined();
        expect(q.correctOptionId).toBeUndefined();
      }
    }
  });

  it("'previous' questions: numericAnswer is N-1, N within [1, max]", () => {
    for (let seed = 0; seed < 300; seed++) {
      const q = generateCountingRangeQuestion(1, seed);
      if (q.kind === "previous") {
        expect(q.prompt).toMatch(/^What number comes right before \d+\?$/);
        const n = Number(q.prompt.match(/before (\d+)\?/)![1]);
        expect(n).toBeGreaterThanOrEqual(1);
        expect(n).toBeLessThanOrEqual(100);
        expect(q.numericAnswer).toBe(n - 1);
        expect(q.options).toBeUndefined();
        expect(q.correctOptionId).toBeUndefined();
      }
    }
  });

  it("'compare' questions: two distinct options, correctOptionId matches the larger", () => {
    for (let seed = 0; seed < 300; seed++) {
      const q = generateCountingRangeQuestion(1, seed);
      if (q.kind === "compare") {
        expect(q.prompt).toBe("Which number is bigger?");
        expect(q.options).toHaveLength(2);
        const [optA, optB] = q.options!;
        expect(optA!.id).toBe("a");
        expect(optB!.id).toBe("b");
        const a = Number(optA!.label);
        const b = Number(optB!.label);
        expect(a).not.toBe(b);
        const expected = a > b ? "a" : "b";
        expect(q.correctOptionId).toBe(expected);
        expect(q.numericAnswer).toBeUndefined();
      }
    }
  });
});

function extractNumbers(q: ReturnType<typeof generateCountingRangeQuestion>): number[] {
  if (q.kind === "compare") {
    return q.options!.map((o) => Number(o.label));
  }
  const match = q.prompt.match(/(\d+)/);
  return match ? [Number(match[1])] : [];
}
