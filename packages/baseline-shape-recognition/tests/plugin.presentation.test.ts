import { describe, expect, it } from "vitest";

import { baselineShapeRecognitionPlugin } from "../src/plugin.js";

describe("baselineShapeRecognitionPlugin.toPresentation", () => {
  it("matches the old central-switch output: choice prompt asks 'what shape is this?'", () => {
    const question = baselineShapeRecognitionPlugin.generateQuestion(1, 42);
    const result = baselineShapeRecognitionPlugin.toPresentation!(question);

    expect(result).toEqual({
      presentation: {
        kind: "choice",
        prompt: `${question.emoji} — what shape is this?`,
        options: question.options,
      },
      correctAnswer: question.correctOptionId,
    });
  });
});
