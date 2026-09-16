import { describe, expect, it } from "vitest";

import { numberSenseRomanNumeralsPlugin } from "../src/plugin.js";

describe("numberSenseRomanNumeralsPlugin.toPresentation", () => {
  it("matches the old central-switch output: choice with question's own prompt/options", () => {
    const question = numberSenseRomanNumeralsPlugin.generateQuestion(1, 42);
    const result = numberSenseRomanNumeralsPlugin.toPresentation!(question);

    expect(result).toEqual({
      presentation: { kind: "choice", prompt: question.prompt, options: question.options },
      correctAnswer: question.correctOptionId,
    });
  });
});
