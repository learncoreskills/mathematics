import { describe, expect, it } from "vitest";

import { baselineCalendarTimeBasicsPlugin } from "../src/plugin.js";

describe("baselineCalendarTimeBasicsPlugin.toPresentation", () => {
  it("matches the old central-switch output: choice with question's own prompt/options", () => {
    const question = baselineCalendarTimeBasicsPlugin.generateQuestion(1, 42);
    const result = baselineCalendarTimeBasicsPlugin.toPresentation!(question);

    expect(result).toEqual({
      presentation: { kind: "choice", prompt: question.prompt, options: question.options },
      correctAnswer: question.correctOptionId,
    });
  });
});
