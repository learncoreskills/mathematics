import { describe, expect, it } from "vitest";

import { generatePrimesFactorsQuestion, isPrime } from "../src/generate.js";

/** Parses the D and N out of an "is-factor" prompt: "Is {D} a factor of {N}?" */
function parseIsFactorPrompt(prompt: string): { d: number; n: number } {
  const match = prompt.match(/^Is (\d+) a factor of (\d+)\?$/);
  if (!match) throw new Error(`unexpected is-factor prompt: ${prompt}`);
  return { d: Number(match[1]), n: Number(match[2]) };
}

/** Parses A and B out of a "common-multiple" prompt: "What is the smallest common multiple of {A} and {B}?" */
function parseCommonMultiplePrompt(prompt: string): { a: number; b: number } {
  const match = prompt.match(/^What is the smallest common multiple of (\d+) and (\d+)\?$/);
  if (!match) throw new Error(`unexpected common-multiple prompt: ${prompt}`);
  return { a: Number(match[1]), b: Number(match[2]) };
}

function gcd(a: number, b: number): number {
  return b === 0 ? a : gcd(b, a % b);
}

describe("isPrime", () => {
  it("is true for known primes", () => {
    for (const n of [2, 3, 5, 7, 11, 13]) {
      expect(isPrime(n)).toBe(true);
    }
  });

  it("is false for known non-primes", () => {
    for (const n of [1, 4, 6, 8, 9, 10]) {
      expect(isPrime(n)).toBe(false);
    }
  });
});

describe("generatePrimesFactorsQuestion", () => {
  it("is deterministic for the same (grade, seed)", () => {
    for (let grade = 1; grade <= 5; grade++) {
      for (let seed = 0; seed < 50; seed++) {
        const a = generatePrimesFactorsQuestion(grade, seed);
        const b = generatePrimesFactorsQuestion(grade, seed);
        expect(a).toEqual(b);
      }
    }
  });

  it("throws for any grade outside 1..5", () => {
    expect(() => generatePrimesFactorsQuestion(0, 1)).toThrow(/invalid grade/);
    expect(() => generatePrimesFactorsQuestion(6, 1)).toThrow(/invalid grade/);
    expect(() => generatePrimesFactorsQuestion(2.5, 1)).toThrow(/invalid grade/);
    expect(() => generatePrimesFactorsQuestion(Number.NaN, 1)).toThrow(/invalid grade/);
  });

  it("grade 4 (is-factor) uses larger numbers than grade 1's (is-prime) range — the ramp is real", () => {
    const grade1Numbers: number[] = [];
    const grade4Numbers: number[] = [];
    for (let seed = 0; seed < 300; seed++) {
      const q1 = generatePrimesFactorsQuestion(1, seed);
      expect(q1.kind).toBe("is-prime");
      grade1Numbers.push(q1.n!);

      const q4 = generatePrimesFactorsQuestion(4, seed);
      expect(q4.kind).toBe("is-factor");
      const { d, n } = parseIsFactorPrompt(q4.prompt);
      grade4Numbers.push(d, n);
    }
    expect(grade1Numbers.every((n) => n <= 20)).toBe(true);
    expect(grade4Numbers.some((n) => n > 20)).toBe(true);
  });

  it("ids are prefixed number-sense-primes-factors-", () => {
    for (let grade = 1; grade <= 5; grade++) {
      for (let seed = 0; seed < 20; seed++) {
        const question = generatePrimesFactorsQuestion(grade, seed);
        expect(question.id.startsWith("number-sense-primes-factors-")).toBe(true);
      }
    }
  });

  it("grades 1 and 2 always generate is-prime; grades 3 and 4 always generate is-factor", () => {
    for (let seed = 0; seed < 50; seed++) {
      expect(generatePrimesFactorsQuestion(1, seed).kind).toBe("is-prime");
      expect(generatePrimesFactorsQuestion(2, seed).kind).toBe("is-prime");
      expect(generatePrimesFactorsQuestion(3, seed).kind).toBe("is-factor");
      expect(generatePrimesFactorsQuestion(4, seed).kind).toBe("is-factor");
    }
  });

  it("grade 5 mixes all three kinds", () => {
    const kinds = new Set<string>();
    for (let seed = 0; seed < 200; seed++) {
      kinds.add(generatePrimesFactorsQuestion(5, seed).kind);
    }
    expect(kinds).toEqual(new Set(["is-prime", "is-factor", "common-multiple"]));
  });

  describe("hard rule: no is-prime question is ever generated for N=1", () => {
    it("holds across 2000 questions spanning grades 1, 2 and 5 with varying seeds", () => {
      let isPrimeQuestionCount = 0;
      for (let seed = 0; seed < 2000; seed++) {
        for (const grade of [1, 2, 5]) {
          const question = generatePrimesFactorsQuestion(grade, seed);
          if (question.kind === "is-prime") {
            isPrimeQuestionCount++;
            expect(question.n).not.toBe(1);
            expect(question.n).toBeGreaterThanOrEqual(2);
          }
        }
      }
      // Sanity check the test actually exercised the is-prime path many times.
      expect(isPrimeQuestionCount).toBeGreaterThan(100);
    });
  });

  it("is-prime: options and correctOptionId are correctly derived from N, for every generated N", () => {
    for (let seed = 0; seed < 500; seed++) {
      for (const grade of [1, 2, 5]) {
        const question = generatePrimesFactorsQuestion(grade, seed);
        if (question.kind !== "is-prime") continue;
        expect(question.options).toEqual([
          { id: "yes", label: "Yes" },
          { id: "no", label: "No" },
        ]);
        expect(question.correctOptionId).toBe(isPrime(question.n!) ? "yes" : "no");
      }
    }
  });

  it("is-factor: correctOptionId always matches the real divisibility of N by D", () => {
    for (let seed = 0; seed < 500; seed++) {
      for (const grade of [3, 4, 5]) {
        const question = generatePrimesFactorsQuestion(grade, seed);
        if (question.kind !== "is-factor") continue;
        const { d, n } = parseIsFactorPrompt(question.prompt);
        expect(question.options).toEqual([
          { id: "yes", label: "Yes" },
          { id: "no", label: "No" },
        ]);
        expect(question.correctOptionId).toBe(n % d === 0 ? "yes" : "no");
      }
    }
  });

  it("common-multiple: A and B are distinct integers in [2,12], numericAnswer is the real LCM", () => {
    let commonMultipleCount = 0;
    for (let seed = 0; seed < 2000; seed++) {
      const question = generatePrimesFactorsQuestion(5, seed);
      if (question.kind !== "common-multiple") continue;
      commonMultipleCount++;
      const { a, b } = parseCommonMultiplePrompt(question.prompt);
      expect(a).not.toBe(b);
      expect(a).toBeGreaterThanOrEqual(2);
      expect(a).toBeLessThanOrEqual(12);
      expect(b).toBeGreaterThanOrEqual(2);
      expect(b).toBeLessThanOrEqual(12);
      const expectedLcm = (a * b) / gcd(a, b);
      expect(question.numericAnswer).toBe(expectedLcm);
    }
    expect(commonMultipleCount).toBeGreaterThan(50);
  });
});
