import { describe, expect, it } from "vitest";

import { numberSenseCountingRangePlugin } from "../src/plugin.js";

function generateUntil(kind: "compare" | "next" | "previous") {
  for (let seed = 0; seed < 2000; seed++) {
    const q = numberSenseCountingRangePlugin.generateQuestion(1, seed);
    if (q.kind === kind) return q;
  }
  throw new Error(`no '${kind}' question found in seed search range`);
}

describe("numberSenseCountingRangePlugin.toPresentation", () => {
  it("matches the old central-switch output for a 'compare' question", () => {
    const question = generateUntil("compare");
    const result = numberSenseCountingRangePlugin.toPresentation!(question);

    expect(result).toEqual({
      presentation: { kind: "choice", prompt: question.prompt, options: question.options! },
      correctAnswer: question.correctOptionId!,
    });
  });

  it("matches the old central-switch output for a 'next' question", () => {
    const question = generateUntil("next");
    const result = numberSenseCountingRangePlugin.toPresentation!(question);
    const n = question.numericAnswer! - 1;

    expect(result).toEqual({
      presentation: { kind: "equation", equation: `${n} + 1` },
      correctAnswer: question.numericAnswer!,
    });
  });

  it("matches the old central-switch output for a 'previous' question", () => {
    const question = generateUntil("previous");
    const result = numberSenseCountingRangePlugin.toPresentation!(question);
    const n = question.numericAnswer! + 1;

    expect(result).toEqual({
      presentation: { kind: "equation", equation: `${n} - 1` },
      correctAnswer: question.numericAnswer!,
    });
  });
});
