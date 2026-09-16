import { describe, expect, it } from "vitest";

import { generateNegativeNumbersQuestion } from "../src/generate.js";

/** Pulls every (possibly negative) integer literal out of a prompt string. */
function extractNumbers(prompt: string): number[] {
  return (prompt.match(/-?\d+/g) ?? []).map(Number);
}

/** Recovers the signed underlying number from a compare option's label. */
function parseCompareValue(label: string): number {
  const debtMatch = label.match(/owes \$(\d+)/);
  if (debtMatch) return -Number(debtMatch[1]);
  return Number(label.replace("°", ""));
}

describe("determinism", () => {
  it.each([1, 2, 3, 4, 5] as const)("grade %i: same (grade, seed) returns a deep-equal question", (grade) => {
    for (let seed = 0; seed < 30; seed++) {
      const a = generateNegativeNumbersQuestion(grade, seed);
      const b = generateNegativeNumbersQuestion(grade, seed);
      expect(a).toEqual(b);
    }
  });
});

describe("invalid grade", () => {
  it.each([0, 6, 2.5, NaN])("throws for grade %s", (grade) => {
    expect(() => generateNegativeNumbersQuestion(grade, 1)).toThrow(/invalid grade/);
  });
});

describe("id prefix", () => {
  it("every generated question id starts with number-sense-negative-numbers-", () => {
    for (let grade = 1; grade <= 5; grade++) {
      for (let seed = 0; seed < 40; seed++) {
        const q = generateNegativeNumbersQuestion(grade, seed);
        expect(q.id.startsWith("number-sense-negative-numbers-")).toBe(true);
        expect(q.id).toBe(`number-sense-negative-numbers-${grade}-${seed}`);
      }
    }
  });
});

describe("grade ramp", () => {
  it("grade 5 uses numbers outside grade 1's [-10, 10] range across a sample", () => {
    const grade1Numbers = Array.from({ length: 200 }, (_, seed) =>
      extractNumbers(generateNegativeNumbersQuestion(1, seed).prompt),
    ).flat();
    const grade5Numbers = Array.from({ length: 200 }, (_, seed) =>
      extractNumbers(generateNegativeNumbersQuestion(5, seed).prompt),
    ).flat();

    expect(grade1Numbers.every((n) => n >= -11 && n <= 11)).toBe(true);
    expect(grade5Numbers.some((n) => n < -10 || n > 10)).toBe(true);
  });
});

describe("grade 1 and 2 — position only", () => {
  it("always produces a position question with numericAnswer set and no options", () => {
    for (const grade of [1, 2] as const) {
      for (let seed = 0; seed < 50; seed++) {
        const q = generateNegativeNumbersQuestion(grade, seed);
        expect(q.kind).toBe("position");
        expect(q.numericAnswer).toBeTypeOf("number");
        expect(q.options).toBeUndefined();
        expect(q.correctOptionId).toBeUndefined();
      }
    }
  });

  it("grade 1 numbers stay within [-11, 11] and grade 2 within [-21, 21] (N +/- 1)", () => {
    for (let seed = 0; seed < 200; seed++) {
      const q1 = generateNegativeNumbersQuestion(1, seed);
      for (const n of extractNumbers(q1.prompt)) {
        expect(n).toBeGreaterThanOrEqual(-11);
        expect(n).toBeLessThanOrEqual(11);
      }

      const q2 = generateNegativeNumbersQuestion(2, seed);
      for (const n of extractNumbers(q2.prompt)) {
        expect(n).toBeGreaterThanOrEqual(-21);
        expect(n).toBeLessThanOrEqual(21);
      }
    }
  });
});

describe("grade 3 — temperature comparison", () => {
  it("always produces a compare question with 2 options, and the colder (smaller) number is correct", () => {
    for (let seed = 0; seed < 200; seed++) {
      const q = generateNegativeNumbersQuestion(3, seed);
      expect(q.kind).toBe("compare");
      expect(q.prompt).toMatch(/colder/);
      expect(q.options).toHaveLength(2);

      const [optA, optB] = q.options!;
      const valueA = parseCompareValue(optA!.label);
      const valueB = parseCompareValue(optB!.label);
      expect(valueA).not.toBe(valueB);
      expect(valueA).toBeGreaterThanOrEqual(-20);
      expect(valueA).toBeLessThanOrEqual(20);

      const expectedCorrectId = valueA < valueB ? optA!.id : optB!.id;
      expect(q.correctOptionId).toBe(expectedCorrectId);
    }
  });
});

describe("grade 4 — debt comparison", () => {
  it("both underlying amounts are negative (dollar figures within [1, 50]) and the more-negative debtor is correct", () => {
    for (let seed = 0; seed < 200; seed++) {
      const q = generateNegativeNumbersQuestion(4, seed);
      expect(q.kind).toBe("compare");
      expect(q.prompt).toMatch(/owes more money/);
      expect(q.options).toHaveLength(2);

      const [optA, optB] = q.options!;
      const dollarA = Number(optA!.label.match(/owes \$(\d+)/)![1]);
      const dollarB = Number(optB!.label.match(/owes \$(\d+)/)![1]);
      expect(dollarA).toBeGreaterThanOrEqual(1);
      expect(dollarA).toBeLessThanOrEqual(50);
      expect(dollarB).toBeGreaterThanOrEqual(1);
      expect(dollarB).toBeLessThanOrEqual(50);
      expect(dollarA).not.toBe(dollarB);

      // Both A and B are negative by construction (range is [-50, -1]); the more negative one
      // (bigger dollar figure) owes more and is therefore correct.
      const expectedCorrectId = dollarA > dollarB ? optA!.id : optB!.id;
      expect(q.correctOptionId).toBe(expectedCorrectId);
    }
  });
});

describe("grade 5 — mixed", () => {
  it("produces both position and compare kinds across many seeds", () => {
    const kinds = new Set<string>();
    for (let seed = 0; seed < 100; seed++) {
      kinds.add(generateNegativeNumbersQuestion(5, seed).kind);
    }
    expect(kinds).toEqual(new Set(["position", "compare"]));
  });

  it("produces both temperature and debt compare contexts across many seeds", () => {
    let sawTemperature = false;
    let sawDebt = false;
    for (let seed = 0; seed < 300; seed++) {
      const q = generateNegativeNumbersQuestion(5, seed);
      if (q.kind === "compare") {
        if (q.prompt.includes("colder")) sawTemperature = true;
        if (q.prompt.includes("owes more money")) sawDebt = true;
      }
    }
    expect(sawTemperature).toBe(true);
    expect(sawDebt).toBe(true);
  });

  it("compare questions have exactly one correct option that genuinely satisfies the comparison", () => {
    for (let seed = 0; seed < 300; seed++) {
      const q = generateNegativeNumbersQuestion(5, seed);
      if (q.kind !== "compare") continue;

      const [optA, optB] = q.options!;
      expect(q.correctOptionId === optA!.id || q.correctOptionId === optB!.id).toBe(true);

      if (q.prompt.includes("owes more money")) {
        const dollarA = Number(optA!.label.match(/owes \$(\d+)/)![1]);
        const dollarB = Number(optB!.label.match(/owes \$(\d+)/)![1]);
        const expectedCorrectId = dollarA > dollarB ? optA!.id : optB!.id;
        expect(q.correctOptionId).toBe(expectedCorrectId);
      } else {
        const valueA = parseCompareValue(optA!.label);
        const valueB = parseCompareValue(optB!.label);
        const expectedCorrectId = valueA < valueB ? optA!.id : optB!.id;
        expect(q.correctOptionId).toBe(expectedCorrectId);
      }
    }
  });

  it("position questions at grade 5 use the wider [-100, 100] range", () => {
    const numbers = Array.from({ length: 300 }, (_, seed) => generateNegativeNumbersQuestion(5, seed))
      .filter((q) => q.kind === "position")
      .flatMap((q) => extractNumbers(q.prompt));
    expect(numbers.every((n) => n >= -101 && n <= 101)).toBe(true);
  });
});
