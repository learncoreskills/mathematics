import { describe, expect, it } from "vitest";

import { placeValueRoundingPlugin } from "../src/plugin.js";

describe("placeValueRoundingPlugin.toPresentation", () => {
  it("matches the old central-switch output: choice with question's own prompt/options", () => {
    const question = placeValueRoundingPlugin.generateQuestion(1, 42);
    const result = placeValueRoundingPlugin.toPresentation!(question);

    expect(result).toEqual({
      presentation: { kind: "choice", prompt: question.prompt, options: question.options },
      correctAnswer: question.correctOptionId,
    });
  });
});
