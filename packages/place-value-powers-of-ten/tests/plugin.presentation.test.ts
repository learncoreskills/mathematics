import { describe, expect, it } from "vitest";

import { placeValuePowersOfTenPlugin } from "../src/plugin.js";

describe("placeValuePowersOfTenPlugin.toPresentation", () => {
  it("matches the old central-switch output: an equation using question's own equation field", () => {
    const question = placeValuePowersOfTenPlugin.generateQuestion(1, 42);
    const result = placeValuePowersOfTenPlugin.toPresentation!(question);

    expect(result).toEqual({
      presentation: { kind: "equation", equation: question.equation },
      correctAnswer: question.correctAnswer,
    });
  });
});
