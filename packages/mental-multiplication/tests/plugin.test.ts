import { validatePluginRegistry } from "@learncoreskills/plugin-engine";
import { describe, expect, it } from "vitest";

import { createMasterySignal, createSession, mentalMultiplicationPlugin } from "../src/plugin.js";

describe("mentalMultiplicationPlugin.validateAnswer", () => {
  it("returns correct: true for the right product", () => {
    const question = mentalMultiplicationPlugin.generateQuestion(1, 1);
    expect(mentalMultiplicationPlugin.validateAnswer(question, question.correctProduct)).toEqual({
      correct: true,
    });
  });

  it("returns correct: false for a wrong product, with the correct answer still readable to reveal", () => {
    const question = mentalMultiplicationPlugin.generateQuestion(1, 1);
    expect(mentalMultiplicationPlugin.validateAnswer(question, question.correctProduct + 1)).toEqual({
      correct: false,
    });
    expect(question.correctProduct).toBeTypeOf("number");
  });
});

describe("createSession", () => {
  it("returns exactly 10 questions, all at the requested grade", () => {
    const session = createSession(3, 42);
    expect(session.grade).toBe(3);
    expect(session.questions).toHaveLength(10);
    for (const question of session.questions) {
      expect(question.grade).toBe(3);
    }
  });

  it("is deterministic for the same (grade, seed)", () => {
    const a = createSession(4, 99);
    const b = createSession(4, 99);
    expect(a).toEqual(b);
  });

  it("supports an abandoned session — signals for a partial subset succeed independently", () => {
    const session = createSession(2, 7);
    const answeredSoFar = session.questions.slice(0, 3);
    for (const question of answeredSoFar) {
      const { correct } = mentalMultiplicationPlugin.validateAnswer(question, question.correctProduct);
      const signal = createMasterySignal(question, correct, 1000, Date.now());
      expect(signal.questionId).toBe(question.id);
      expect(signal.correct).toBe(true);
    }
  });
});

describe("createMasterySignal", () => {
  it("produces exactly the FR-009 shape", () => {
    const question = mentalMultiplicationPlugin.generateQuestion(1, 1);
    const timestamp = 1_700_000_000_000;
    const signal = createMasterySignal(question, true, 1500, timestamp);

    expect(signal).toEqual({
      competencyId: "math.multiplication.mental",
      grade: question.grade,
      correct: true,
      timeMs: 1500,
      timestamp,
      questionId: question.id,
    });
  });

  it("omits endReason when not provided", () => {
    const question = mentalMultiplicationPlugin.generateQuestion(1, 1);
    const signal = createMasterySignal(question, true, 1500, 1_700_000_000_000);
    expect(signal).not.toHaveProperty("endReason");
  });

  it("includes endReason when provided", () => {
    const question = mentalMultiplicationPlugin.generateQuestion(1, 1);
    const signal = createMasterySignal(question, false, 1500, 1_700_000_000_000, "timeout");
    expect(signal.endReason).toBe("timeout");
  });
});

describe("FR-011 — conforms to the plugin-engine contract without redefining it", () => {
  it("validates successfully against validatePluginRegistry", () => {
    const competencies = [
      {
        id: "math.multiplication.mental",
        nameKey: "competency.math.multiplication.mental.name",
        descriptionKey: "competency.math.multiplication.mental.description",
        subjectId: "mathematics",
        targetGrade: 1 as const,
        gradeCount: 5,
        prerequisiteIds: [],
      },
    ];
    const result = validatePluginRegistry([mentalMultiplicationPlugin], competencies);
    expect(result.valid).toBe(true);
    expect(result.errors).toEqual([]);
  });
});
