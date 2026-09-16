import { describe, expect, it } from "vitest";

import { generateSquaresQuestion } from "../src/generate.js";
import type { SquaresQuestion } from "../src/types.js";

const SEEDS = Array.from({ length: 1000 }, (_, i) => i);

/** "recognize" questions only expose their N through the prompt text. */
function extractRecognizeN(question: SquaresQuestion): number {
  const match = question.prompt.match(/^Is (\d+) a square number\?$/);
  if (!match) throw new Error(`unexpected recognize prompt: ${question.prompt}`);
  return Number(match[1]);
}

/** "recall" questions only expose their base n through the prompt text. */
function extractRecallN(question: SquaresQuestion): number {
  const match = question.prompt.match(/^What is (\d+) squared\?$/);
  if (!match) throw new Error(`unexpected recall prompt: ${question.prompt}`);
  return Number(match[1]);
}

describe("determinism", () => {
  it.each([1, 2, 3, 4, 5] as const)("grade %i: same (grade, seed) returns a deep-equal question", (grade) => {
    const a = generateSquaresQuestion(grade, 12345);
    const b = generateSquaresQuestion(grade, 12345);
    expect(a).toEqual(b);
  });
});

describe("invalid grade", () => {
  it.each([0, 6, 2.5, NaN])("throws for grade %s", (grade) => {
    expect(() => generateSquaresQuestion(grade, 1)).toThrow(/invalid grade/);
  });
});

describe("id prefix", () => {
  it("every generated question id starts with number-sense-squares-", () => {
    for (const grade of [1, 2, 3, 4, 5] as const) {
      for (const seed of SEEDS.slice(0, 200)) {
        const q = generateSquaresQuestion(grade, seed);
        expect(q.id.startsWith("number-sense-squares-")).toBe(true);
      }
    }
  });
});

describe("grade ramp — recognize kind (grades 1-3)", () => {
  it("grade 1 numbers stay within [1,25]", () => {
    for (const seed of SEEDS) {
      const n = extractRecognizeN(generateSquaresQuestion(1, seed));
      expect(n).toBeGreaterThanOrEqual(1);
      expect(n).toBeLessThanOrEqual(25);
    }
  });

  it("grade 2 numbers stay within [1,64]", () => {
    for (const seed of SEEDS) {
      const n = extractRecognizeN(generateSquaresQuestion(2, seed));
      expect(n).toBeGreaterThanOrEqual(1);
      expect(n).toBeLessThanOrEqual(64);
    }
  });

  it("grade 3 numbers stay within [1,144]", () => {
    for (const seed of SEEDS) {
      const n = extractRecognizeN(generateSquaresQuestion(3, seed));
      expect(n).toBeGreaterThanOrEqual(1);
      expect(n).toBeLessThanOrEqual(144);
    }
  });

  it("grade 3 uses numbers outside grade 1's [1,25] range across many seeds (the ramp is real)", () => {
    const usesLarger = SEEDS.some((seed) => extractRecognizeN(generateSquaresQuestion(3, seed)) > 25);
    expect(usesLarger).toBe(true);
  });

  it("has a fixed [yes, no] option order and shape", () => {
    const q = generateSquaresQuestion(1, 1);
    expect(q.options).toEqual([
      { id: "yes", label: "Yes" },
      { id: "no", label: "No" },
    ]);
  });
});

describe("grade ramp — recall kind (grades 4-5)", () => {
  it("grade 4 base n is always within [1,8]", () => {
    for (const seed of SEEDS) {
      const n = extractRecallN(generateSquaresQuestion(4, seed));
      expect(n).toBeGreaterThanOrEqual(1);
      expect(n).toBeLessThanOrEqual(8);
    }
  });

  it("grade 5 base n is always within [1,12]", () => {
    for (const seed of SEEDS) {
      const n = extractRecallN(generateSquaresQuestion(5, seed));
      expect(n).toBeGreaterThanOrEqual(1);
      expect(n).toBeLessThanOrEqual(12);
    }
  });

  it("grade 5 base can reach up to 12 while grade 4 tops out at 8", () => {
    const grade4Max = Math.max(...SEEDS.map((seed) => extractRecallN(generateSquaresQuestion(4, seed))));
    const grade5Max = Math.max(...SEEDS.map((seed) => extractRecallN(generateSquaresQuestion(5, seed))));
    expect(grade4Max).toBe(8);
    expect(grade5Max).toBe(12);
  });
});

describe("recognize correctness (rule 6)", () => {
  it("correctOptionId genuinely reflects whether N is a perfect square, across many seeds and grades", () => {
    for (const grade of [1, 2, 3] as const) {
      for (const seed of SEEDS) {
        const q = generateSquaresQuestion(grade, seed);
        const n = extractRecognizeN(q);
        const expected = Number.isInteger(Math.sqrt(n)) ? "yes" : "no";
        expect(q.correctOptionId).toBe(expected);
      }
    }
  });

  it("when N is a perfect square (whether from the force-square branch or by chance), the answer is always yes", () => {
    const squareSeeds = SEEDS.filter((seed) => {
      const n = extractRecognizeN(generateSquaresQuestion(1, seed));
      return Number.isInteger(Math.sqrt(n));
    });
    // Roughly half of grade 1 seeds force a square, plus some coincidental squares — expect a
    // healthy sample either way, confirming the force-square branch is actually exercised.
    expect(squareSeeds.length).toBeGreaterThan(SEEDS.length / 4);
    for (const seed of squareSeeds) {
      expect(generateSquaresQuestion(1, seed).correctOptionId).toBe("yes");
    }
  });
});

describe("recall correctness (rule 6)", () => {
  it("numericAnswer really is n*n for grade 4 and grade 5", () => {
    for (const grade of [4, 5] as const) {
      for (const seed of SEEDS) {
        const q = generateSquaresQuestion(grade, seed);
        const n = extractRecallN(q);
        expect(q.numericAnswer).toBe(n * n);
      }
    }
  });
});
