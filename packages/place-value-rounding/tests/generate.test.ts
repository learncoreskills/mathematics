import { describe, expect, it } from "vitest";

import { generateRoundingQuestion, pickDistractorLabels, roundHalfUp } from "../src/generate.js";
import type { RoundingQuestion } from "../src/types.js";

const SEEDS = Array.from({ length: 300 }, (_, i) => i);

const DECIMAL_LABEL_RE = /^\d+\.\d{1,3}$/;

/** Extracts { n, targetLabel } from an integer-grade prompt: `Round ${n} to the nearest ${target}.` */
function parseIntegerPrompt(prompt: string): { n: number; targetLabel: string } {
  const match = /^Round (\d+) to the nearest (10|100|1,000)\.$/.exec(prompt);
  if (!match) {
    throw new Error(`prompt did not match integer format: ${prompt}`);
  }
  return { n: Number(match[1]), targetLabel: match[2]! };
}

/** Extracts { original, precisionLabel } from a decimal-grade prompt. */
function parseDecimalPrompt(prompt: string): { original: string; precisionLabel: string } {
  const match = /^Round (\d+\.\d+) to (1|2) decimal places?\.$/.exec(prompt);
  if (!match) {
    throw new Error(`prompt did not match decimal format: ${prompt}`);
  }
  return { original: match[1]!, precisionLabel: match[2]! };
}

/**
 * Independent (digit-based, no floats) round-half-up of a decimal string to `targetDecimalPlaces`
 * places. Assumes `original` has exactly one more fractional digit than the target — true for
 * every question this package generates — so only that one extra digit decides the direction.
 */
function expectedDecimalRound(original: string, targetDecimalPlaces: number): string {
  const [wholePart, fracPart] = original.split(".") as [string, string];
  const keptDigits = fracPart.slice(0, targetDecimalPlaces).split("").map(Number);
  const roundDigit = Number(fracPart[targetDecimalPlaces]);
  const wholeDigits = wholePart.split("").map(Number);

  if (roundDigit >= 5) {
    let i = keptDigits.length - 1;
    let carry = 1;
    while (i >= 0 && carry === 1) {
      const sum = keptDigits[i]! + carry;
      keptDigits[i] = sum % 10;
      carry = sum >= 10 ? 1 : 0;
      i--;
    }
    let j = wholeDigits.length - 1;
    while (j >= 0 && carry === 1) {
      const sum = wholeDigits[j]! + carry;
      wholeDigits[j] = sum % 10;
      carry = sum >= 10 ? 1 : 0;
      j--;
    }
    if (carry === 1) {
      wholeDigits.unshift(1);
    }
  }

  const wholeStr = wholeDigits.join("");
  const fracStr = keptDigits.join("").padStart(targetDecimalPlaces, "0");
  return `${wholeStr}.${fracStr}`;
}

function correctLabelOf(question: RoundingQuestion): string {
  const option = question.options.find((o) => o.id === question.correctOptionId);
  if (!option) {
    throw new Error(`correctOptionId ${question.correctOptionId} not found among options`);
  }
  return option.label;
}

describe("roundHalfUp", () => {
  it("rounds a value exactly halfway between two multiples UP", () => {
    expect(roundHalfUp(25, 10)).toBe(30);
    expect(roundHalfUp(250, 100)).toBe(300);
    expect(roundHalfUp(5, 10)).toBe(10);
  });

  it("rounds a value below the halfway point DOWN", () => {
    expect(roundHalfUp(24, 10)).toBe(20);
    expect(roundHalfUp(240, 100)).toBe(200);
    expect(roundHalfUp(4, 10)).toBe(0);
  });

  it("rounds a value above the halfway point UP", () => {
    expect(roundHalfUp(26, 10)).toBe(30);
    expect(roundHalfUp(260, 100)).toBe(300);
  });

  it("handles zero", () => {
    expect(roundHalfUp(0, 10)).toBe(0);
    expect(roundHalfUp(0, 1000)).toBe(0);
  });

  it("is a no-op on an exact multiple", () => {
    expect(roundHalfUp(100, 10)).toBe(100);
    expect(roundHalfUp(1000, 1000)).toBe(1000);
  });
});

describe("determinism", () => {
  it.each([1, 2, 3, 4, 5] as const)(
    "grade %i: same (grade, seed) returns a deep-equal question",
    (grade) => {
      const a = generateRoundingQuestion(grade, 12345);
      const b = generateRoundingQuestion(grade, 12345);
      expect(a).toEqual(b);
    },
  );
});

describe("invalid grade", () => {
  it.each([0, 6, 2.5, NaN])("throws for grade %s", (grade) => {
    expect(() => generateRoundingQuestion(grade, 1)).toThrow(/invalid grade/);
  });
});

describe("per-grade rounding target", () => {
  it("grade 1 always rounds to the nearest 10, grade 3 always to the nearest 1,000", () => {
    for (const seed of SEEDS) {
      const g1 = parseIntegerPrompt(generateRoundingQuestion(1, seed).prompt);
      expect(g1.targetLabel).toBe("10");
      const g3 = parseIntegerPrompt(generateRoundingQuestion(3, seed).prompt);
      expect(g3.targetLabel).toBe("1,000");
    }
  });

  it("grade 2 always rounds to the nearest 100", () => {
    for (const seed of SEEDS) {
      const g2 = parseIntegerPrompt(generateRoundingQuestion(2, seed).prompt);
      expect(g2.targetLabel).toBe("100");
    }
  });

  it("grade 4 always shows a 2-decimal-place original number", () => {
    for (const seed of SEEDS) {
      const { original, precisionLabel } = parseDecimalPrompt(
        generateRoundingQuestion(4, seed).prompt,
      );
      expect(precisionLabel).toBe("1");
      expect(original.split(".")[1]!).toHaveLength(2);
    }
  });

  it("grade 5 always shows a 3-decimal-place original number", () => {
    for (const seed of SEEDS) {
      const { original, precisionLabel } = parseDecimalPrompt(
        generateRoundingQuestion(5, seed).prompt,
      );
      expect(precisionLabel).toBe("2");
      expect(original.split(".")[1]!).toHaveLength(3);
    }
  });
});

describe("question id", () => {
  it("always starts with place-value-rounding-", () => {
    for (const grade of [1, 2, 3, 4, 5] as const) {
      for (const seed of SEEDS) {
        const question = generateRoundingQuestion(grade, seed);
        expect(question.id.startsWith("place-value-rounding-")).toBe(true);
      }
    }
  });
});

describe("options — shape and correctness", () => {
  it("exactly 4 distinct-label options, exactly one matches correctOptionId", () => {
    for (const grade of [1, 2, 3, 4, 5] as const) {
      for (const seed of SEEDS) {
        const question = generateRoundingQuestion(grade, seed);
        expect(question.options).toHaveLength(4);

        const ids = question.options.map((o) => o.id).sort();
        expect(ids).toEqual(["opt-0", "opt-1", "opt-2", "opt-3"]);

        const labels = question.options.map((o) => o.label);
        expect(new Set(labels).size).toBe(4);

        const matches = question.options.filter((o) => o.id === question.correctOptionId);
        expect(matches).toHaveLength(1);
      }
    }
  });

  it("integer grades (1-3): the labeled correct option is genuinely the rounded value", () => {
    for (const grade of [1, 2, 3] as const) {
      for (const seed of SEEDS) {
        const question = generateRoundingQuestion(grade, seed);
        const { n, targetLabel } = parseIntegerPrompt(question.prompt);
        const unit = targetLabel === "10" ? 10 : targetLabel === "100" ? 100 : 1000;
        const expected = String(Math.round(n / unit) * unit);
        expect(correctLabelOf(question)).toBe(expected);
      }
    }
  });

  it("decimal grades (4-5): the labeled correct option is genuinely the rounded value", () => {
    for (const grade of [4, 5] as const) {
      for (const seed of SEEDS) {
        const question = generateRoundingQuestion(grade, seed);
        const { original, precisionLabel } = parseDecimalPrompt(question.prompt);
        const targetDecimalPlaces = Number(precisionLabel);
        const expected = expectedDecimalRound(original, targetDecimalPlaces);
        expect(correctLabelOf(question)).toBe(expected);
      }
    }
  });
});

describe("no floating-point artifacts in decimal labels", () => {
  it("every label on a grade 4 or 5 question matches a clean decimal format", () => {
    for (const grade of [4, 5] as const) {
      for (const seed of SEEDS) {
        const question = generateRoundingQuestion(grade, seed);
        for (const option of question.options) {
          expect(option.label).toMatch(DECIMAL_LABEL_RE);
        }
        const { original } = parseDecimalPrompt(question.prompt);
        expect(original).toMatch(DECIMAL_LABEL_RE);
      }
    }
  });
});

describe("pickDistractorLabels", () => {
  it("uses candidate labels first, in order, skipping the correct label and duplicates", () => {
    const result = pickDistractorLabels("10", ["20", "30", "20", "40"], (k) => `fallback-${k}`);
    expect(result).toEqual(["20", "30", "40"]);
  });

  it("falls back when candidates run short (e.g. n=0 leaves too few valid non-negative distractors)", () => {
    // Reproduces the real n=0, unit=10 case: floor/ceil/original all collapse to "0" (the
    // correct label itself), leaving too few candidates and forcing the fallback.
    const result = pickDistractorLabels("0", ["0", "0", "10", "20"], (k) => `fallback-${k}`);
    expect(result).toEqual(["10", "20", "fallback-1"]);
  });

  it("falls back entirely when every candidate collides with the correct label", () => {
    const result = pickDistractorLabels("5", ["5", "5"], (k) => `fallback-${k}`);
    expect(result).toEqual(["fallback-1", "fallback-2", "fallback-3"]);
  });
});

describe("real n=0 edge case reaches the fallback through the public API", () => {
  it("grade 1 rounding a number that rounds to 0 still produces 4 distinct, correct options", () => {
    // Scan seeds until we find one where n rounds to (or near) 0, to exercise the fallback path
    // through generateRoundingQuestion itself, not just the unit-tested helper above.
    let sawSmallCorrectValue = false;
    for (let seed = 0; seed < 2000; seed++) {
      const question = generateRoundingQuestion(1, seed);
      const correctLabel = question.options.find((o) => o.id === question.correctOptionId)!.label;
      if (Number(correctLabel) <= 10) {
        sawSmallCorrectValue = true;
        expect(question.options).toHaveLength(4);
        expect(new Set(question.options.map((o) => o.label)).size).toBe(4);
      }
    }
    expect(sawSmallCorrectValue).toBe(true);
  });
});
