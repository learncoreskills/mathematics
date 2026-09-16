import { validatePluginRegistry } from "@learncoreskills/plugin-engine";
import { describe, expect, it } from "vitest";

import { createMasterySignal, createSession, mentalAdditionPlugin } from "../src/plugin.js";

describe("mentalAdditionPlugin.validateAnswer", () => {
  it("returns correct: true for the right sum", () => {
    const question = mentalAdditionPlugin.generateQuestion(1, 1);
    expect(mentalAdditionPlugin.validateAnswer(question, question.correctSum)).toEqual({
      correct: true,
    });
  });

  it("returns correct: false for a wrong sum, with the correct answer still readable to reveal", () => {
    const question = mentalAdditionPlugin.generateQuestion(1, 1);
    expect(mentalAdditionPlugin.validateAnswer(question, question.correctSum - 1)).toEqual({
      correct: false,
    });
    expect(question.correctSum).toBeTypeOf("number");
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
      const { correct } = mentalAdditionPlugin.validateAnswer(question, question.correctSum);
      const signal = createMasterySignal(question, correct, 1000, Date.now());
      expect(signal.questionId).toBe(question.id);
      expect(signal.correct).toBe(true);
    }
  });
});

describe("createMasterySignal", () => {
  it("produces exactly the FR-008 shape", () => {
    const question = mentalAdditionPlugin.generateQuestion(1, 1);
    const timestamp = 1_700_000_000_000;
    const signal = createMasterySignal(question, true, 1500, timestamp);

    expect(signal).toEqual({
      competencyId: "math.addition.mental",
      grade: question.grade,
      correct: true,
      timeMs: 1500,
      timestamp,
      questionId: question.id,
    });
  });

  it("omits endReason when not provided", () => {
    const question = mentalAdditionPlugin.generateQuestion(1, 1);
    const signal = createMasterySignal(question, true, 1500, 1_700_000_000_000);
    expect(signal).not.toHaveProperty("endReason");
  });

  it("includes endReason when provided", () => {
    const question = mentalAdditionPlugin.generateQuestion(1, 1);
    const signal = createMasterySignal(question, false, 1500, 1_700_000_000_000, "timeout");
    expect(signal.endReason).toBe("timeout");
  });
});

describe("FR-010 — conforms to the plugin-engine contract without redefining it", () => {
  it("validates successfully against validatePluginRegistry", () => {
    const competencies = [
      {
        id: "math.addition.mental",
        nameKey: "competency.math.addition.mental.name",
        descriptionKey: "competency.math.addition.mental.description",
        subjectId: "mathematics",
        targetGrade: 1 as const,
        gradeCount: 5,
        prerequisiteIds: [],
      },
    ];
    const result = validatePluginRegistry([mentalAdditionPlugin], competencies);
    expect(result.valid).toBe(true);
    expect(result.errors).toEqual([]);
  });
});
