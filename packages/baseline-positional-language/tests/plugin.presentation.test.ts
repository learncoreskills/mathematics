import { describe, expect, it } from "vitest";

import { baselinePositionalLanguagePlugin } from "../src/plugin.js";

describe("baselinePositionalLanguagePlugin.toPresentation", () => {
  it("matches the old central-switch output: choice prompt combines scene and subjectLabel", () => {
    const question = baselinePositionalLanguagePlugin.generateQuestion(1, 42);
    const result = baselinePositionalLanguagePlugin.toPresentation!(question);

    expect(result).toEqual({
      presentation: {
        kind: "choice",
        prompt: `${question.scene}\nWhere is ${question.subjectLabel}?`,
        options: question.options,
      },
      correctAnswer: question.correctOptionId,
    });
  });
});
