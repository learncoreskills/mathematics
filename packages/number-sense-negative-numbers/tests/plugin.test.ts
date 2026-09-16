import { validatePluginRegistry } from "@learncoreskills/plugin-engine";
import { describe, expect, it } from "vitest";

import {
  createMasterySignal,
  createSession,
  numberSenseNegativeNumbersPlugin,
} from "../src/plugin.js";
import { COMPETENCY_ID } from "../src/types.js";

describe("numberSenseNegativeNumbersPlugin.validateAnswer", () => {
  it("position: correct iff answer === numericAnswer", () => {
    const question = numberSenseNegativeNumbersPlugin.generateQuestion(1, 1);
    expect(question.kind).toBe("position");
    expect(
      numberSenseNegativeNumbersPlugin.validateAnswer(question, question.numericAnswer!),
    ).toEqual({ correct: true });
    expect(
      numberSenseNegativeNumbersPlugin.validateAnswer(question, question.numericAnswer! + 1),
    ).toEqual({ correct: false });
  });

  it("compare: correct iff answer === correctOptionId", () => {
    const question = numberSenseNegativeNumbersPlugin.generateQuestion(3, 1);
    expect(question.kind).toBe("compare");
    expect(
      numberSenseNegativeNumbersPlugin.validateAnswer(question, question.correctOptionId!),
    ).toEqual({ correct: true });
    const wrongOptionId = question.options!.find((o) => o.id !== question.correctOptionId)!.id;
    expect(numberSenseNegativeNumbersPlugin.validateAnswer(question, wrongOptionId)).toEqual({
      correct: false,
    });
  });

  it("is total: never throws regardless of answer type, for either question kind", () => {
    const positionQuestion = numberSenseNegativeNumbersPlugin.generateQuestion(2, 1);
    const compareQuestion = numberSenseNegativeNumbersPlugin.generateQuestion(4, 1);
    expect(() =>
      numberSenseNegativeNumbersPlugin.validateAnswer(positionQuestion, "nonsense"),
    ).not.toThrow();
    expect(() => numberSenseNegativeNumbersPlugin.validateAnswer(compareQuestion, 42)).not.toThrow();
    expect(numberSenseNegativeNumbersPlugin.validateAnswer(positionQuestion, "nonsense")).toEqual({
      correct: false,
    });
    expect(numberSenseNegativeNumbersPlugin.validateAnswer(compareQuestion, 42)).toEqual({
      correct: false,
    });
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
    const a = createSession(5, 99);
    const b = createSession(5, 99);
    expect(a).toEqual(b);
  });

  it("supports an abandoned session — signals for a partial subset succeed independently", () => {
    const session = createSession(1, 7);
    const answeredSoFar = session.questions.slice(0, 3);
    for (const question of answeredSoFar) {
      const { correct } = numberSenseNegativeNumbersPlugin.validateAnswer(
        question,
        question.numericAnswer!,
      );
      const signal = createMasterySignal(question, correct, 1000, Date.now());
      expect(signal.questionId).toBe(question.id);
      expect(signal.correct).toBe(true);
    }
  });
});

describe("createMasterySignal", () => {
  it("produces the expected shape", () => {
    const question = numberSenseNegativeNumbersPlugin.generateQuestion(1, 1);
    const timestamp = 1_700_000_000_000;
    const signal = createMasterySignal(question, true, 1500, timestamp);

    expect(signal).toEqual({
      competencyId: COMPETENCY_ID,
      grade: question.grade,
      correct: true,
      timeMs: 1500,
      timestamp,
      questionId: question.id,
    });
  });

  it("omits endReason when not provided", () => {
    const question = numberSenseNegativeNumbersPlugin.generateQuestion(1, 1);
    const signal = createMasterySignal(question, true, 1500, 1_700_000_000_000);
    expect(signal).not.toHaveProperty("endReason");
  });

  it("includes endReason when provided", () => {
    const question = numberSenseNegativeNumbersPlugin.generateQuestion(1, 1);
    const signal = createMasterySignal(question, false, 1500, 1_700_000_000_000, "timeout");
    expect(signal.endReason).toBe("timeout");
  });
});

describe("conforms to the plugin-engine contract without redefining it", () => {
  it("validates successfully against validatePluginRegistry", () => {
    const competencies = [
      {
        id: COMPETENCY_ID,
        nameKey: `competency.${COMPETENCY_ID}.name`,
        descriptionKey: `competency.${COMPETENCY_ID}.description`,
        subjectId: "mathematics",
        targetGrade: 1 as const,
        gradeCount: 5,
        prerequisiteIds: [],
      },
    ];
    const result = validatePluginRegistry([numberSenseNegativeNumbersPlugin], competencies);
    expect(result.valid).toBe(true);
    expect(result.errors).toEqual([]);
  });
});
