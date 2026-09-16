import { describe, expect, it } from "vitest";

import {
  COMPETENCY_ID,
  createMasterySignal,
  createSession,
  numberSenseSquaresPlugin,
} from "../src/plugin.js";

describe("numberSenseSquaresPlugin.validateAnswer", () => {
  it("recognize: returns correct: true for the right option id", () => {
    const question = numberSenseSquaresPlugin.generateQuestion(1, 1);
    expect(question.kind).toBe("recognize");
    expect(numberSenseSquaresPlugin.validateAnswer(question, question.correctOptionId!)).toEqual({
      correct: true,
    });
  });

  it("recognize: returns correct: false for the wrong option id", () => {
    const question = numberSenseSquaresPlugin.generateQuestion(1, 1);
    const wrong = question.correctOptionId === "yes" ? "no" : "yes";
    expect(numberSenseSquaresPlugin.validateAnswer(question, wrong)).toEqual({ correct: false });
  });

  it("recall: returns correct: true for the right numeric answer", () => {
    const question = numberSenseSquaresPlugin.generateQuestion(4, 1);
    expect(question.kind).toBe("recall");
    expect(numberSenseSquaresPlugin.validateAnswer(question, question.numericAnswer!)).toEqual({
      correct: true,
    });
  });

  it("recall: returns correct: false for a wrong numeric answer, with the correct answer still readable to reveal", () => {
    const question = numberSenseSquaresPlugin.generateQuestion(4, 1);
    expect(numberSenseSquaresPlugin.validateAnswer(question, question.numericAnswer! + 1)).toEqual({
      correct: false,
    });
    expect(question.numericAnswer).toBeTypeOf("number");
  });

  it("is total and correct across many seeds for both kinds", () => {
    for (const grade of [1, 2, 3, 4, 5] as const) {
      for (let seed = 0; seed < 200; seed++) {
        const question = numberSenseSquaresPlugin.generateQuestion(grade, seed);
        if (question.kind === "recognize") {
          expect(numberSenseSquaresPlugin.validateAnswer(question, question.correctOptionId!)).toEqual({
            correct: true,
          });
          expect(numberSenseSquaresPlugin.validateAnswer(question, "not-a-real-option")).toEqual({
            correct: false,
          });
        } else {
          expect(numberSenseSquaresPlugin.validateAnswer(question, question.numericAnswer!)).toEqual({
            correct: true,
          });
          expect(numberSenseSquaresPlugin.validateAnswer(question, question.numericAnswer! + 1)).toEqual({
            correct: false,
          });
        }
      }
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
      const answer = question.kind === "recognize" ? question.correctOptionId! : question.numericAnswer!;
      const { correct } = numberSenseSquaresPlugin.validateAnswer(question, answer);
      const signal = createMasterySignal(question, correct, 1000, Date.now());
      expect(signal.questionId).toBe(question.id);
      expect(signal.correct).toBe(true);
    }
  });
});

describe("createMasterySignal", () => {
  it("produces exactly the FR-008 shape", () => {
    const question = numberSenseSquaresPlugin.generateQuestion(1, 1);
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
    const question = numberSenseSquaresPlugin.generateQuestion(1, 1);
    const signal = createMasterySignal(question, true, 1500, 1_700_000_000_000);
    expect(signal).not.toHaveProperty("endReason");
  });

  it("includes endReason when provided", () => {
    const question = numberSenseSquaresPlugin.generateQuestion(1, 1);
    const signal = createMasterySignal(question, false, 1500, 1_700_000_000_000, "timeout");
    expect(signal.endReason).toBe("timeout");
  });
});
