import { describe, expect, it } from "vitest";

import { baselineConcreteAdditionSubtractionPlugin } from "../src/plugin.js";

describe("baselineConcreteAdditionSubtractionPlugin.toPresentation", () => {
  it("matches the old central-switch output: emoji-repeated equation with the operator between", () => {
    const question = baselineConcreteAdditionSubtractionPlugin.generateQuestion(1, 42);
    const result = baselineConcreteAdditionSubtractionPlugin.toPresentation!(question);

    expect(result).toEqual({
      presentation: {
        kind: "equation",
        equation: `${question.emoji.repeat(question.leftCount)} ${question.operator} ${question.emoji.repeat(question.rightCount)}`,
      },
      correctAnswer: question.correctAnswer,
    });
  });
});
