import { describe, expect, it } from "vitest";

import { mentalAdditionPlugin } from "../src/plugin.js";

describe("mentalAdditionPlugin.toPresentation", () => {
  it("matches the old central-switch output: an equation of operandA + operandB, correctAnswer correctSum", () => {
    const question = mentalAdditionPlugin.generateQuestion(3, 42);
    const result = mentalAdditionPlugin.toPresentation!(question);

    expect(result).toEqual({
      presentation: { kind: "equation", equation: `${question.operandA} + ${question.operandB}` },
      correctAnswer: question.correctSum,
    });
  });

  it("is deterministic for the same question", () => {
    const question = mentalAdditionPlugin.generateQuestion(2, 7);
    expect(mentalAdditionPlugin.toPresentation!(question)).toEqual(
      mentalAdditionPlugin.toPresentation!(question),
    );
  });
});
