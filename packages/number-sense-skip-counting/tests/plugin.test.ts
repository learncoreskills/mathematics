import { validatePluginRegistry } from "@learncoreskills/plugin-engine";
import { describe, expect, it } from "vitest";

import { COMPETENCY_ID, createMasterySignal, createSession, numberSenseSkipCountingPlugin } from "../src/plugin.js";

describe("numberSenseSkipCountingPlugin.validateAnswer", () => {
  it("returns correct: true for the right answer", () => {
    const question = numberSenseSkipCountingPlugin.generateQuestion(1, 1);
    expect(numberSenseSkipCountingPlugin.validateAnswer(question, question.correctAnswer)).toEqual({
      correct: true,
    });
  });

  it("returns correct: false for a wrong answer, with the correct answer still readable to reveal", () => {
    const question = numberSenseSkipCountingPlugin.generateQuestion(1, 1);
    expect(numberSenseSkipCountingPlugin.validateAnswer(question, question.correctAnswer - 1)).toEqual({
      correct: false,
    });
    expect(question.correctAnswer).toBeTypeOf("number");
  });

  it("is total and correct across many generated questions", () => {
    for (let seed = 0; seed < 200; seed++) {
      const question = numberSenseSkipCountingPlugin.generateQuestion(3, seed);
      expect(numberSenseSkipCountingPlugin.validateAnswer(question, question.correctAnswer)).toEqual({
        correct: true,
      });
      expect(numberSenseSkipCountingPlugin.validateAnswer(question, question.correctAnswer + 1)).toEqual({
        correct: false,
      });
    }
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
      const { correct } = numberSenseSkipCountingPlugin.validateAnswer(question, question.correctAnswer);
      const signal = createMasterySignal(question, correct, 1000, Date.now());
      expect(signal.questionId).toBe(question.id);
      expect(signal.correct).toBe(true);
    }
  });
});

describe("createMasterySignal", () => {
  it("produces exactly the FR-008 shape", () => {
    const question = numberSenseSkipCountingPlugin.generateQuestion(1, 1);
    const timestamp = 1_700_000_000_000;
    const signal = createMasterySignal(question, true, 1500, timestamp);

    expect(signal).toEqual({
      competencyId: "math.number-sense.skip-counting",
      grade: question.grade,
      correct: true,
      timeMs: 1500,
      timestamp,
      questionId: question.id,
    });
  });

  it("omits endReason when not provided", () => {
    const question = numberSenseSkipCountingPlugin.generateQuestion(1, 1);
    const signal = createMasterySignal(question, true, 1500, 1_700_000_000_000);
    expect(signal).not.toHaveProperty("endReason");
  });

  it("includes endReason when provided", () => {
    const question = numberSenseSkipCountingPlugin.generateQuestion(1, 1);
    const signal = createMasterySignal(question, false, 1500, 1_700_000_000_000, "timeout");
    expect(signal.endReason).toBe("timeout");
  });
});

describe("FR-010 — conforms to the plugin-engine contract without redefining it", () => {
  it("validates successfully against validatePluginRegistry", () => {
    const competencies = [
      {
        id: COMPETENCY_ID,
        nameKey: "competency.math.number-sense.skip-counting.name",
        descriptionKey: "competency.math.number-sense.skip-counting.description",
        subjectId: "mathematics",
        targetGrade: 1 as const,
        gradeCount: 5,
        prerequisiteIds: [],
      },
    ];
    const result = validatePluginRegistry([numberSenseSkipCountingPlugin], competencies);
    expect(result.valid).toBe(true);
    expect(result.errors).toEqual([]);
  });
});
