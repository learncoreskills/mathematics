import { describe, expect, it } from "vitest";

import { numberSenseOrdinalsPlugin } from "../src/plugin.js";

describe("numberSenseOrdinalsPlugin.toPresentation", () => {
  it("matches the old central-switch output: choice with question's own prompt/options", () => {
    const question = numberSenseOrdinalsPlugin.generateQuestion(1, 42);
    const result = numberSenseOrdinalsPlugin.toPresentation!(question);

    expect(result).toEqual({
      presentation: { kind: "choice", prompt: question.prompt, options: question.options },
      correctAnswer: question.correctOptionId,
    });
  });
});
