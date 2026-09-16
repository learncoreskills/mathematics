import { describe, expect, it } from "vitest";

import { numberSenseNegativeNumbersPlugin } from "../src/plugin.js";

// grade 1 is always "position"; grade 3 is always "compare" (data-model.md per-grade config).
function generateUntil(kind: "compare" | "position") {
  const grade = kind === "compare" ? 3 : 1;
  for (let seed = 0; seed < 2000; seed++) {
    const q = numberSenseNegativeNumbersPlugin.generateQuestion(grade, seed);
    if (q.kind === kind) return q;
  }
  throw new Error(`no '${kind}' question found in seed search range`);
}

describe("numberSenseNegativeNumbersPlugin.toPresentation", () => {
  it("matches the old central-switch output for a 'compare' question", () => {
    const question = generateUntil("compare");
    const result = numberSenseNegativeNumbersPlugin.toPresentation!(question);

    expect(result).toEqual({
      presentation: { kind: "choice", prompt: question.prompt, options: question.options! },
      correctAnswer: question.correctOptionId!,
    });
  });

  it("matches the old central-switch output for a 'position' question", () => {
    const question = generateUntil("position");
    const result = numberSenseNegativeNumbersPlugin.toPresentation!(question);
    const n = question.numericAnswer! - 1;

    expect(result).toEqual({
      presentation: { kind: "equation", equation: `${n} + 1` },
      correctAnswer: question.numericAnswer!,
    });
  });
});
