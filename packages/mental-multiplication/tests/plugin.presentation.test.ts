import { describe, expect, it } from "vitest";

import { mentalMultiplicationPlugin } from "../src/plugin.js";

describe("mentalMultiplicationPlugin.toPresentation", () => {
  it("matches the old central-switch output: an equation of factorA × factorB, correctAnswer correctProduct", () => {
    const question = mentalMultiplicationPlugin.generateQuestion(3, 42);
    const result = mentalMultiplicationPlugin.toPresentation!(question);

    expect(result).toEqual({
      presentation: { kind: "equation", equation: `${question.factorA} × ${question.factorB}` },
      correctAnswer: question.correctProduct,
    });
  });

  it("is deterministic for the same question", () => {
    const question = mentalMultiplicationPlugin.generateQuestion(2, 7);
    expect(mentalMultiplicationPlugin.toPresentation!(question)).toEqual(
      mentalMultiplicationPlugin.toPresentation!(question),
    );
  });
});
