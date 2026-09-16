import { describe, expect, it } from "vitest";

import { placeValueMultiplyDivideTenPlugin } from "../src/plugin.js";

describe("placeValueMultiplyDivideTenPlugin.toPresentation", () => {
  it("matches the old central-switch output: an equation using question's own equation field", () => {
    const question = placeValueMultiplyDivideTenPlugin.generateQuestion(1, 42);
    const result = placeValueMultiplyDivideTenPlugin.toPresentation!(question);

    expect(result).toEqual({
      presentation: { kind: "equation", equation: question.equation },
      correctAnswer: question.correctAnswer,
    });
  });
});
