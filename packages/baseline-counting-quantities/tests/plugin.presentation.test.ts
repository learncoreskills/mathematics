import { describe, expect, it } from "vitest";

import { baselineCountingQuantitiesPlugin } from "../src/plugin.js";

function generateUntil(
  predicate: (q: ReturnType<typeof baselineCountingQuantitiesPlugin.generateQuestion>) => boolean,
) {
  for (let seed = 0; seed < 2000; seed++) {
    const q = baselineCountingQuantitiesPlugin.generateQuestion(1, seed);
    if (predicate(q)) return q;
  }
  throw new Error("no matching question found in seed search range");
}

describe("baselineCountingQuantitiesPlugin.toPresentation", () => {
  it("matches the old central-switch output for a 'counting' question", () => {
    const question = generateUntil((q) => q.kind === "counting");
    const result = baselineCountingQuantitiesPlugin.toPresentation!(question);
    const q = question as Extract<typeof question, { kind: "counting" }>;

    expect(result).toEqual({
      presentation: { kind: "equation", equation: q.emoji.repeat(q.count) },
      correctAnswer: q.correctAnswer,
    });
  });

  it("matches the old central-switch output for a 'subitizing' question", () => {
    const question = generateUntil((q) => q.kind === "subitizing");
    const result = baselineCountingQuantitiesPlugin.toPresentation!(question);
    const q = question as Extract<typeof question, { kind: "subitizing" }>;

    expect(result).toEqual({
      presentation: { kind: "equation", equation: q.emoji.repeat(q.count) },
      correctAnswer: q.correctAnswer,
    });
  });

  it("matches the old central-switch output for a 'digit' question", () => {
    const question = generateUntil((q) => q.kind === "digit");
    const result = baselineCountingQuantitiesPlugin.toPresentation!(question);
    const q = question as Extract<typeof question, { kind: "digit" }>;

    expect(result).toEqual({
      presentation: {
        kind: "choice",
        prompt: `${q.emoji.repeat(q.count)} — which number is this?`,
        options: q.options,
      },
      correctAnswer: q.correctOptionId,
    });
  });

  it("matches the old central-switch output for a 'compare-groups' question", () => {
    const question = generateUntil((q) => q.kind === "compare-groups");
    const result = baselineCountingQuantitiesPlugin.toPresentation!(question);
    const q = question as Extract<typeof question, { kind: "compare-groups" }>;

    expect(result).toEqual({
      presentation: {
        kind: "choice",
        prompt: `${q.leftEmoji.repeat(q.leftCount)}   vs   ${q.rightEmoji.repeat(q.rightCount)} — which side has more?`,
        options: q.options,
      },
      correctAnswer: q.correctOptionId,
    });
  });
});
