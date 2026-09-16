import { describe, expect, it } from "vitest";

import { numberSenseSquaresPlugin } from "../src/plugin.js";

// Grades 1-3 always generate "recognize"; grades 4-5 always generate "recall" (generate.ts).
function generateUntil(kind: "recall" | "recognize") {
  const grade = kind === "recall" ? 4 : 1;
  for (let seed = 0; seed < 2000; seed++) {
    const q = numberSenseSquaresPlugin.generateQuestion(grade, seed);
    if (q.kind === kind) return q;
  }
  throw new Error(`no '${kind}' question found in seed search range`);
}

describe("numberSenseSquaresPlugin.toPresentation", () => {
  it("matches the old central-switch output for a 'recall' question: n × n equation", () => {
    const question = generateUntil("recall");
    const result = numberSenseSquaresPlugin.toPresentation!(question);
    const n = Math.sqrt(question.numericAnswer!);

    expect(result).toEqual({
      presentation: { kind: "equation", equation: `${n} × ${n}` },
      correctAnswer: question.numericAnswer!,
    });
  });

  it("matches the old central-switch output for a 'recognize' question", () => {
    const question = generateUntil("recognize");
    const result = numberSenseSquaresPlugin.toPresentation!(question);

    expect(result).toEqual({
      presentation: { kind: "choice", prompt: question.prompt, options: question.options! },
      correctAnswer: question.correctOptionId!,
    });
  });
});
