import { describe, expect, it } from "vitest";

import { numberSenseSkipCountingPlugin } from "../src/plugin.js";

describe("numberSenseSkipCountingPlugin.toPresentation", () => {
  it("matches the old central-switch output: an equation of the sequence's first three terms", () => {
    const question = numberSenseSkipCountingPlugin.generateQuestion(1, 42);
    const result = numberSenseSkipCountingPlugin.toPresentation!(question);

    expect(result).toEqual({
      presentation: {
        kind: "equation",
        equation: `${question.sequence[0]}, ${question.sequence[1]}, ${question.sequence[2]}`,
      },
      correctAnswer: question.correctAnswer,
    });
  });
});
