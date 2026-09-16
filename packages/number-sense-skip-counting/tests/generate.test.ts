import { describe, expect, it } from "vitest";

import { generateSkipCountingQuestion } from "../src/generate.js";

const SEEDS = Array.from({ length: 200 }, (_, i) => i);

const GRADE_CONFIG = {
  1: { step: 2, maxRange: 20 },
  2: { step: 2, maxRange: 50 },
  3: { step: 5, maxRange: 100 },
  4: { step: 10, maxRange: 200 },
} as const;

describe.each([1, 2, 3, 4] as const)("Grade %i", (grade) => {
  const { step, maxRange } = GRADE_CONFIG[grade];

  it(`always uses step ${step} and stays within [0, ${maxRange}]`, () => {
    for (const seed of SEEDS) {
      const q = generateSkipCountingQuestion(grade, seed);
      expect(q.step).toBe(step);
      expect(q.sequence[0]).toBeGreaterThanOrEqual(0);
      expect(q.correctAnswer).toBeLessThanOrEqual(maxRange);
    }
  });
});

describe("Grade 5 — variable step", () => {
  it("only ever uses a step from [2, 5, 10, 25, 50], within max range 500", () => {
    for (const seed of SEEDS) {
      const q = generateSkipCountingQuestion(5, seed);
      expect([2, 5, 10, 25, 50]).toContain(q.step);
      expect(q.sequence[0]).toBeGreaterThanOrEqual(0);
      expect(q.correctAnswer).toBeLessThanOrEqual(500);
    }
  });
});

describe("arithmetic progression", () => {
  it.each([1, 2, 3, 4, 5] as const)(
    "grade %i: sequence is a genuine progression with the stated step, and correctAnswer is the 4th term",
    (grade) => {
      for (const seed of SEEDS) {
        const q = generateSkipCountingQuestion(grade, seed);
        const [a, b, c] = q.sequence;
        expect(b - a).toBe(q.step);
        expect(c - b).toBe(q.step);
        expect(q.correctAnswer).toBe(c + q.step);
        expect(q.prompt).toBe(`${a}, ${b}, ${c}, ?`);
      }
    },
  );
});

describe("determinism", () => {
  it.each([1, 2, 3, 4, 5] as const)("grade %i: same (grade, seed) returns a deep-equal question", (grade) => {
    const a = generateSkipCountingQuestion(grade, 12345);
    const b = generateSkipCountingQuestion(grade, 12345);
    expect(a).toEqual(b);
  });
});

describe("invalid grade", () => {
  it.each([0, 6, 2.5, NaN])("throws for grade %s", (grade) => {
    expect(() => generateSkipCountingQuestion(grade, 1)).toThrow(/invalid grade/);
  });
});

describe("id prefix", () => {
  it.each([1, 2, 3, 4, 5] as const)("grade %i: id starts with number-sense-skip-counting-", (grade) => {
    for (const seed of SEEDS) {
      const q = generateSkipCountingQuestion(grade, seed);
      expect(q.id.startsWith("number-sense-skip-counting-")).toBe(true);
    }
  });
});

describe("the ramp is real — grade 5 uses larger steps/ranges than grade 1", () => {
  it("grade 5 produces at least one sequence value > 20 or a step other than 2, across many seeds", () => {
    const grade1Questions = SEEDS.map((seed) => generateSkipCountingQuestion(1, seed));
    const grade5Questions = SEEDS.map((seed) => generateSkipCountingQuestion(5, seed));

    // Sanity: grade 1 never exceeds its own max range.
    for (const q of grade1Questions) {
      expect(q.step).toBe(2);
      expect(q.correctAnswer).toBeLessThanOrEqual(20);
    }

    const grade5ExceedsGrade1Range = grade5Questions.some(
      (q) => q.sequence.some((value) => value > 20) || q.step !== 2,
    );
    expect(grade5ExceedsGrade1Range).toBe(true);
  });
});
