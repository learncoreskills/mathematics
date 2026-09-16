import { describe, expect, it } from "vitest";

import { baselineDirectComparisonPlugin } from "../src/plugin.js";

describe("baselineDirectComparisonPlugin.toPresentation", () => {
  it("matches the old central-switch output: choice with question's own prompt/options", () => {
    const question = baselineDirectComparisonPlugin.generateQuestion(1, 42);
    const result = baselineDirectComparisonPlugin.toPresentation!(question);

    expect(result).toEqual({
      presentation: { kind: "choice", prompt: question.prompt, options: question.options },
      correctAnswer: question.correctOptionId,
    });
  });
});
