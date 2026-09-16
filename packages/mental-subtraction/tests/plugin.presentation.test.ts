import { describe, expect, it } from "vitest";

import { mentalSubtractionPlugin } from "../src/plugin.js";

describe("mentalSubtractionPlugin.toPresentation", () => {
  it("matches the old central-switch output: an equation of minuend - subtrahend, correctAnswer correctDifference", () => {
    const question = mentalSubtractionPlugin.generateQuestion(3, 42);
    const result = mentalSubtractionPlugin.toPresentation!(question);

    expect(result).toEqual({
      presentation: { kind: "equation", equation: `${question.minuend} - ${question.subtrahend}` },
      correctAnswer: question.correctDifference,
    });
  });

  it("is deterministic for the same question", () => {
    const question = mentalSubtractionPlugin.generateQuestion(2, 7);
    expect(mentalSubtractionPlugin.toPresentation!(question)).toEqual(
      mentalSubtractionPlugin.toPresentation!(question),
    );
  });
});
