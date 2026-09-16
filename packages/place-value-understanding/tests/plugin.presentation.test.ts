import { describe, expect, it } from "vitest";

import { placeValueUnderstandingPlugin } from "../src/plugin.js";

describe("placeValueUnderstandingPlugin.toPresentation", () => {
  it("matches the old central-switch output: choice with question's own prompt/options", () => {
    const question = placeValueUnderstandingPlugin.generateQuestion(1, 42);
    const result = placeValueUnderstandingPlugin.toPresentation!(question);

    expect(result).toEqual({
      presentation: { kind: "choice", prompt: question.prompt, options: question.options },
      correctAnswer: question.correctOptionId,
    });
  });
});
