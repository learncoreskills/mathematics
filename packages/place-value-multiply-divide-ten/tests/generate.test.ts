import { describe, expect, it } from "vitest";

import { generateMultiplyDivideTenQuestion } from "../src/generate.js";
import type { MultiplyDivideTenQuestion } from "../src/types.js";

const SEEDS = Array.from({ length: 1000 }, (_, i) => i);

/** Matches "N × M" or "N ÷ M", where N may have exactly one decimal place (e.g. "12.3"). */
const EQUATION_PATTERN = /^(\d+(?:\.(\d))?) (×|÷) (\d+)$/;

/**
 * Parses an equation string and recomputes its expected result independently of the production
 * code's internal arithmetic — using integer/decimal-digit math only, never float division or
 * multiplication — so tests never merely echo back what generate.ts already computed.
 */
function expectedResultFromEquation(equation: string): number {
  const match = EQUATION_PATTERN.exec(equation);
  if (!match) {
    throw new Error(`equation did not match expected pattern: ${equation}`);
  }
  const [, left, fracDigit, operator, rightStr] = match;
  const right = Number(rightStr);

  if (fracDigit === undefined) {
    const leftValue = Number(left);
    return operator === "×" ? leftValue * right : leftValue / right;
  }

  // left is a one-decimal-place number like "12.3": reconstruct as a scaled integer (tenths)
  // from its digits, never via float parsing/division, then apply the operator in integer space.
  // Group 1 is mandatory in EQUATION_PATTERN, so `left` is always defined once match succeeds.
  const whole = Number(left!.split(".")[0] ?? "0");
  const tenths = whole * 10 + Number(fracDigit);
  if (operator === "×" && right === 10) return tenths;
  if (operator === "×" && right === 100) return tenths * 10;
  throw new Error(`unexpected decimal-operand equation: ${equation}`);
}

describe("determinism (rule 1)", () => {
  it.each([1, 2, 3, 4, 5] as const)("grade %i: same (grade, seed) returns a deep-equal question", (grade) => {
    const a = generateMultiplyDivideTenQuestion(grade, 12345);
    const b = generateMultiplyDivideTenQuestion(grade, 12345);
    expect(a).toEqual(b);
  });

  it("produces different questions across many seeds at grade 5 (sanity: rng is actually consumed)", () => {
    const equations = new Set(SEEDS.map((seed) => generateMultiplyDivideTenQuestion(5, seed).equation));
    expect(equations.size).toBeGreaterThan(1);
  });
});

describe("invalid grade (rule 2)", () => {
  it.each([0, 6, 2.5, NaN])("throws for grade %s", (grade) => {
    expect(() => generateMultiplyDivideTenQuestion(grade, 1)).toThrow(/invalid grade/);
  });
});

describe("per-grade multiplier/divisor and operator invariants (rule 3)", () => {
  it("grade 1 always multiplies by 10", () => {
    for (const seed of SEEDS) {
      const q = generateMultiplyDivideTenQuestion(1, seed);
      expect(q.operator).toBe("×");
      expect(q.equation.endsWith("× 10")).toBe(true);
    }
  });

  it("grade 2 always multiplies by 100", () => {
    for (const seed of SEEDS) {
      const q = generateMultiplyDivideTenQuestion(2, seed);
      expect(q.operator).toBe("×");
      expect(q.equation.endsWith("× 100")).toBe(true);
    }
  });

  it("grade 3 always multiplies by 1000", () => {
    for (const seed of SEEDS) {
      const q = generateMultiplyDivideTenQuestion(3, seed);
      expect(q.operator).toBe("×");
      expect(q.equation.endsWith("× 1000")).toBe(true);
    }
  });

  it("grade 4 always divides", () => {
    for (const seed of SEEDS) {
      const q = generateMultiplyDivideTenQuestion(4, seed);
      expect(q.operator).toBe("÷");
    }
  });

  it("grade 4 uses both divisor 10 and divisor 100 across many seeds", () => {
    const divisors = new Set(SEEDS.map((seed) => generateMultiplyDivideTenQuestion(4, seed).equation.split("÷ ")[1]));
    expect(divisors.has("10")).toBe(true);
    expect(divisors.has("100")).toBe(true);
  });

  it("grade 5 shows a mix of both operators, and at least one decimal-looking equation", () => {
    const questions: MultiplyDivideTenQuestion[] = SEEDS.map((seed) =>
      generateMultiplyDivideTenQuestion(5, seed),
    );
    const operators = new Set(questions.map((q) => q.operator));
    expect(operators.has("×")).toBe(true);
    expect(operators.has("÷")).toBe(true);
    expect(questions.some((q) => q.equation.includes("."))).toBe(true);
  });
});

describe("id prefix (rule 5)", () => {
  it.each([1, 2, 3, 4, 5] as const)("grade %i: every generated id starts with the competency prefix", (grade) => {
    for (const seed of SEEDS) {
      const q = generateMultiplyDivideTenQuestion(grade, seed);
      expect(q.id.startsWith("place-value-multiply-divide-ten-")).toBe(true);
    }
  });
});

describe("even division (rule 6)", () => {
  it("grade 4: dividend is always evenly divisible by its divisor", () => {
    for (const seed of SEEDS) {
      const q = generateMultiplyDivideTenQuestion(4, seed);
      const match = EQUATION_PATTERN.exec(q.equation);
      expect(match).not.toBeNull();
      const dividend = Number(match![1]);
      const divisor = Number(match![4]);
      expect(dividend % divisor).toBe(0);
    }
  });

  it("grade 5: every division question's dividend is always evenly divisible by its divisor", () => {
    for (const seed of SEEDS) {
      const q = generateMultiplyDivideTenQuestion(5, seed);
      if (q.operator !== "÷") continue;
      const match = EQUATION_PATTERN.exec(q.equation);
      expect(match).not.toBeNull();
      const dividend = Number(match![1]);
      const divisor = Number(match![4]);
      expect(dividend % divisor).toBe(0);
    }
  });
});

describe("equation/correctAnswer agreement with real arithmetic (rule 7)", () => {
  it.each([1, 2, 3, 4, 5] as const)("grade %i: correctAnswer always matches the equation's real result", (grade) => {
    for (const seed of SEEDS) {
      const q = generateMultiplyDivideTenQuestion(grade, seed);
      expect(q.correctAnswer).toBe(expectedResultFromEquation(q.equation));
    }
  });
});

describe("no floating-point artifacts (rule 8)", () => {
  it("grade 5: every decimal-looking equation and answer is cleanly formatted", () => {
    for (const seed of SEEDS) {
      const q = generateMultiplyDivideTenQuestion(5, seed);
      if (!q.equation.includes(".")) continue;
      // Exactly one decimal place, no trailing float noise like "12.299999999999999".
      expect(q.equation).toMatch(/^\d+\.\d (×|÷) \d+$/);
      expect(Number.isInteger(q.correctAnswer)).toBe(true);
      expect(String(q.correctAnswer)).not.toMatch(/\./);
    }
  });
});
