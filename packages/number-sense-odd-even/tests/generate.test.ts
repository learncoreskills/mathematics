import { describe, expect, it } from "vitest";

import { generateOddEvenQuestion } from "../src/generate.js";
import type { OddEvenQuestion } from "../src/types.js";

const SEEDS = Array.from({ length: 200 }, (_, i) => i);

/** Extracts the number N from an "identify" question's prompt: `Is ${N} odd or even?`. */
function numberFromIdentifyPrompt(question: OddEvenQuestion): number {
  const match = /^Is (\d+) odd or even\?$/.exec(question.prompt);
  if (!match) {
    throw new Error(`prompt did not match identify format: ${question.prompt}`);
  }
  return Number(match[1]);
}

function parityOf(n: number): "odd" | "even" {
  return n % 2 !== 0 ? "odd" : "even";
}

describe("determinism", () => {
  it.each([1, 2, 3, 4, 5] as const)(
    "grade %i: same (grade, seed) returns a deep-equal question",
    (grade) => {
      const a = generateOddEvenQuestion(grade, 12345);
      const b = generateOddEvenQuestion(grade, 12345);
      expect(a).toEqual(b);
    },
  );
});

describe("invalid grade", () => {
  it.each([0, 6, 2.5, NaN])("throws for grade %s", (grade) => {
    expect(() => generateOddEvenQuestion(grade, 1)).toThrow(/invalid grade/);
  });
});

describe("grade ramp", () => {
  it("grade 4 produces numbers outside grade 1's range", () => {
    const grade1Numbers = SEEDS.map((seed) =>
      numberFromIdentifyPrompt(generateOddEvenQuestion(1, seed)),
    );
    const grade4Numbers = SEEDS.map((seed) =>
      numberFromIdentifyPrompt(generateOddEvenQuestion(4, seed)),
    );

    expect(grade1Numbers.every((n) => n <= 20)).toBe(true);
    expect(grade4Numbers.some((n) => n > 20)).toBe(true);
  });
});

describe("question id", () => {
  it("always starts with number-sense-odd-even-", () => {
    for (const grade of [1, 2, 3, 4, 5] as const) {
      for (const seed of SEEDS) {
        const question = generateOddEvenQuestion(grade, seed);
        expect(question.id.startsWith("number-sense-odd-even-")).toBe(true);
      }
    }
  });
});

describe("identify — correctness", () => {
  it("the correct option always matches the number's real parity", () => {
    for (const grade of [1, 2, 3, 4] as const) {
      for (const seed of SEEDS) {
        const question = generateOddEvenQuestion(grade, seed);
        expect(question.kind).toBe("identify");
        const n = numberFromIdentifyPrompt(question);
        expect(question.correctOptionId).toBe(parityOf(n));
        expect(question.options).toEqual([
          { id: "odd", label: "Odd" },
          { id: "even", label: "Even" },
        ]);
      }
    }
  });

  it("grade 5 identify questions are also correct", () => {
    for (const seed of SEEDS) {
      const question = generateOddEvenQuestion(5, seed);
      if (question.kind !== "identify") continue;
      const n = numberFromIdentifyPrompt(question);
      expect(question.correctOptionId).toBe(parityOf(n));
    }
  });
});

describe("grade 5 — both kinds occur", () => {
  it("produces a mix of identify and odd-one-out questions", () => {
    const kinds = new Set(SEEDS.map((seed) => generateOddEvenQuestion(5, seed).kind));
    expect(kinds.has("identify")).toBe(true);
    expect(kinds.has("odd-one-out")).toBe(true);
  });
});

describe("odd-one-out — correctness", () => {
  it("exactly one option has a different parity, and it's the correctOptionId", () => {
    let checked = 0;
    for (const seed of SEEDS) {
      const question = generateOddEvenQuestion(5, seed);
      if (question.kind !== "odd-one-out") continue;
      checked++;

      expect(question.prompt).toBe("Which of these numbers is the odd one out?");
      expect(question.options).toHaveLength(4);
      expect(question.options.map((o) => o.id).sort()).toEqual(["a", "b", "c", "d"]);

      const parities = question.options.map((o) => parityOf(Number(o.label)));
      const oddCount = parities.filter((p) => p === "odd").length;
      const evenCount = parities.filter((p) => p === "even").length;
      expect([oddCount, evenCount].sort()).toEqual([1, 3]);

      const minorityParity = oddCount === 1 ? "odd" : "even";
      const oddOneOutOptions = question.options.filter(
        (o) => parityOf(Number(o.label)) === minorityParity,
      );
      expect(oddOneOutOptions).toHaveLength(1);
      expect(question.correctOptionId).toBe(oddOneOutOptions[0]!.id);

      // All four numeric labels are distinct.
      const values = question.options.map((o) => Number(o.label));
      expect(new Set(values).size).toBe(4);
      for (const v of values) {
        expect(v).toBeGreaterThanOrEqual(0);
        expect(v).toBeLessThanOrEqual(10_000);
      }
    }
    expect(checked).toBeGreaterThan(0);
  });
});
