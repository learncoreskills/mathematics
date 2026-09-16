import { describe, expect, it } from "vitest";

import { numberSensePrimesFactorsPlugin } from "../src/plugin.js";

// Grades 1-2 always generate "is-prime", grades 3-4 always "is-factor" — neither ever produces
// "common-multiple". Only grade 5 mixes all three kinds (see generate.ts), so search there.
function generateUntil(kind: "common-multiple" | "other") {
  for (let seed = 0; seed < 2000; seed++) {
    const q = numberSensePrimesFactorsPlugin.generateQuestion(5, seed);
    if (kind === "common-multiple" ? q.kind === "common-multiple" : q.kind !== "common-multiple") {
      return q;
    }
  }
  throw new Error(`no '${kind}' question found in seed search range`);
}

describe("numberSensePrimesFactorsPlugin.toPresentation", () => {
  it("matches the old central-switch output for a 'common-multiple' question, extracting LCM(a, b) from the prompt", () => {
    const question = generateUntil("common-multiple");
    const result = numberSensePrimesFactorsPlugin.toPresentation!(question);
    const match = question.prompt.match(/of (\d+) and (\d+)/);
    const equation = match ? `LCM(${match[1]}, ${match[2]})` : question.prompt;

    expect(result).toEqual({
      presentation: { kind: "equation", equation },
      correctAnswer: question.numericAnswer!,
    });
  });

  it("matches the old central-switch output for a non-'common-multiple' question", () => {
    const question = generateUntil("other");
    const result = numberSensePrimesFactorsPlugin.toPresentation!(question);

    expect(result).toEqual({
      presentation: { kind: "choice", prompt: question.prompt, options: question.options! },
      correctAnswer: question.correctOptionId!,
    });
  });
});
