import { describe, expect, it } from "vitest";

import { numberSenseOddEvenPlugin } from "../src/plugin.js";

describe("numberSenseOddEvenPlugin.toPresentation", () => {
  it("matches the old central-switch output: choice with question's own prompt/options", () => {
    const question = numberSenseOddEvenPlugin.generateQuestion(1, 42);
    const result = numberSenseOddEvenPlugin.toPresentation!(question);

    expect(result).toEqual({
      presentation: { kind: "choice", prompt: question.prompt, options: question.options },
      correctAnswer: question.correctOptionId,
    });
  });
});
