import { describe, expect, it } from "vitest";

import { mentalDivisionPlugin } from "../src/plugin.js";

describe("mentalDivisionPlugin.toPresentation", () => {
  it("matches the old central-switch output: an equation of dividend ÷ divisor, correctAnswer correctQuotient", () => {
    const question = mentalDivisionPlugin.generateQuestion(3, 42);
    const result = mentalDivisionPlugin.toPresentation!(question);

    expect(result).toEqual({
      presentation: { kind: "equation", equation: `${question.dividend} ÷ ${question.divisor}` },
      correctAnswer: question.correctQuotient,
    });
  });

  it("is deterministic for the same question", () => {
    const question = mentalDivisionPlugin.generateQuestion(2, 7);
    expect(mentalDivisionPlugin.toPresentation!(question)).toEqual(
      mentalDivisionPlugin.toPresentation!(question),
    );
  });
});
