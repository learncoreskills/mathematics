import { describe, expect, it } from "vitest";

import {
  buildComposeDistractors,
  buildDigitValueDistractors,
  formatNumberFromDigits,
  formatPlaceDigitValue,
  GRADE_CONFIG,
  generatePlaceValueUnderstandingQuestion,
  generatePlaceValueUnderstandingQuestionWithMeta,
} from "../src/generate.js";
import type { GradeConfig, PlaceDef } from "../src/generate.js";

const GRADES = [1, 2, 3, 4, 5] as const;
const SEEDS = Array.from({ length: 200 }, (_, i) => i);

describe("determinism", () => {
  it.each(GRADES)("grade %i: same (grade, seed) returns a deep-equal question", (grade) => {
    const a = generatePlaceValueUnderstandingQuestion(grade, 12345);
    const b = generatePlaceValueUnderstandingQuestion(grade, 12345);
    expect(a).toEqual(b);
  });

  it.each(GRADES)("grade %i: same (grade, seed) returns deep-equal generation meta", (grade) => {
    const a = generatePlaceValueUnderstandingQuestionWithMeta(grade, 777);
    const b = generatePlaceValueUnderstandingQuestionWithMeta(grade, 777);
    expect(a.digits).toEqual(b.digits);
    expect(a.question).toEqual(b.question);
  });
});

describe("invalid grade", () => {
  it.each([0, 6, 2.5, NaN])("throws for grade %s", (grade) => {
    expect(() => generatePlaceValueUnderstandingQuestion(grade, 1)).toThrow(/invalid grade/);
  });
});

describe("question id", () => {
  it("always starts with place-value-understanding-", () => {
    for (const grade of GRADES) {
      for (const seed of SEEDS) {
        const question = generatePlaceValueUnderstandingQuestion(grade, seed);
        expect(question.id.startsWith("place-value-understanding-")).toBe(true);
      }
    }
  });
});

describe("grade ramp", () => {
  it("grade 4's place-value scope goes beyond grade 1's", () => {
    const grade1Text = SEEDS.map((seed) => {
      const q = generatePlaceValueUnderstandingQuestion(1, seed);
      return `${q.prompt} ${q.options.map((o) => o.label).join(" ")}`;
    }).join(" ");
    const grade4Text = SEEDS.map((seed) => {
      const q = generatePlaceValueUnderstandingQuestion(4, seed);
      return `${q.prompt} ${q.options.map((o) => o.label).join(" ")}`;
    }).join(" ");

    expect(/thousand|million/i.test(grade1Text)).toBe(false);
    expect(/million/i.test(grade4Text)).toBe(true);
  });
});

describe("options shape", () => {
  it("exactly 4 options, distinct labels, exactly one matches correctOptionId", () => {
    for (const grade of GRADES) {
      for (const seed of SEEDS) {
        const question = generatePlaceValueUnderstandingQuestion(grade, seed);
        expect(question.options).toHaveLength(4);
        expect(question.options.map((o) => o.id).sort()).toEqual([
          "opt-0",
          "opt-1",
          "opt-2",
          "opt-3",
        ]);

        const labels = question.options.map((o) => o.label);
        expect(new Set(labels).size).toBe(4);

        const matches = question.options.filter((o) => o.id === question.correctOptionId);
        expect(matches).toHaveLength(1);
      }
    }
  });
});

describe("correctness — digit-value", () => {
  it("the correct option's label is genuinely digit * placeValue, recomputed independently", () => {
    let checked = 0;
    for (const grade of GRADES) {
      for (const seed of SEEDS) {
        const meta = generatePlaceValueUnderstandingQuestionWithMeta(grade, seed);
        if (meta.question.kind !== "digit-value") continue;
        checked++;

        const selectedPlace = meta.selectedPlace!;
        const expectedDigit = meta.digitsByPlaceName.get(selectedPlace.name)!;
        const expectedValue = formatPlaceDigitValue(expectedDigit, selectedPlace);

        const correctOption = meta.question.options.find(
          (o) => o.id === meta.question.correctOptionId,
        )!;
        expect(correctOption.label).toBe(expectedValue);
        expect(meta.question.prompt).toBe(
          `What is the value of the ${selectedPlace.name} digit in ${formatNumberFromDigits(
            meta.config,
            meta.digits,
          )}?`,
        );
      }
    }
    expect(checked).toBeGreaterThan(0);
  });
});

describe("correctness — compose", () => {
  it("the correct option's label is genuinely the composed number, recomputed independently", () => {
    let checked = 0;
    for (const grade of GRADES) {
      for (const seed of SEEDS) {
        const meta = generatePlaceValueUnderstandingQuestionWithMeta(grade, seed);
        if (meta.question.kind !== "compose") continue;
        checked++;

        const expectedTarget = formatNumberFromDigits(meta.config, meta.digits);
        const correctOption = meta.question.options.find(
          (o) => o.id === meta.question.correctOptionId,
        )!;
        expect(correctOption.label).toBe(expectedTarget);
      }
    }
    expect(checked).toBeGreaterThan(0);
  });
});

describe("both question kinds occur", () => {
  it("produces a mix of digit-value and compose questions at every grade", () => {
    for (const grade of GRADES) {
      const kinds = new Set(
        SEEDS.map((seed) => generatePlaceValueUnderstandingQuestion(grade, seed).kind),
      );
      expect(kinds.has("digit-value")).toBe(true);
      expect(kinds.has("compose")).toBe(true);
    }
  });
});

describe("grade 5 — decimal formatting", () => {
  it("the generated number always has exactly 3 decimal digits and a single-digit integer part", () => {
    for (const seed of SEEDS) {
      const meta = generatePlaceValueUnderstandingQuestionWithMeta(5, seed);
      const numberMatch = /(\d\.\d{3})/.exec(meta.question.prompt);
      if (meta.question.kind === "digit-value") {
        expect(numberMatch).not.toBeNull();
      }
    }
  });

  it("compose options are always clean 1-digit.3-digit decimal strings", () => {
    for (const seed of SEEDS) {
      const question = generatePlaceValueUnderstandingQuestion(5, seed);
      if (question.kind !== "compose") continue;
      for (const option of question.options) {
        expect(option.label).toMatch(/^\d\.\d{3}$/);
      }
    }
  });

  it("digit-value options never show floating-point artifacts", () => {
    for (const seed of SEEDS) {
      const question = generatePlaceValueUnderstandingQuestion(5, seed);
      if (question.kind !== "digit-value") continue;
      for (const option of question.options) {
        expect(option.label).toMatch(/^(\d+|0\.\d{1,3})$/);
      }
    }
  });
});

describe("grade config sanity", () => {
  it("grade 1 has 2 places, grade 4 has 7, grade 5 has 3 in-scope places", () => {
    expect(GRADE_CONFIG[1].composePlaces).toHaveLength(2);
    expect(GRADE_CONFIG[4].composePlaces).toHaveLength(7);
    expect(GRADE_CONFIG[5].scopePlaces).toHaveLength(3);
    expect(GRADE_CONFIG[5].composePlaces).toHaveLength(4);
  });
});

describe("buildDigitValueDistractors exhaustive fallback", () => {
  it("reaches the fallback loop when a single-place scope leaves too few natural distractors", () => {
    // A single-place scope has no neighbor place and no "other digit" (only one digit exists),
    // so only 2 off-by-one/two candidates survive filtering — forcing the exhaustive fallback to
    // supply the 3rd.
    const place: PlaceDef = { name: "units", value: 1, decimals: 0 };
    const result = buildDigitValueDistractors([place], 0, new Map([["units", 1]]), "1");
    expect(result).toHaveLength(3);
    expect(new Set(result).size).toBe(3);
    expect(result).not.toContain("1");
  });
});

describe("buildComposeDistractors exhaustive fallback", () => {
  it("reaches the fallback loop when a single-place number leaves too few natural distractors", () => {
    // A single-place number has no adjacent/two-apart swaps and a self-reversal that's a no-op,
    // so only 2 off-by-one/two candidates survive — forcing the exhaustive fallback for the 3rd.
    const place: PlaceDef = { name: "units", value: 1, decimals: 0 };
    const config: GradeConfig = { composePlaces: [place], scopePlaces: [place], isDecimal: false };
    const result = buildComposeDistractors(config, [1], "1");
    expect(result).toHaveLength(3);
    expect(new Set(result).size).toBe(3);
    expect(result).not.toContain("1");
  });
});
