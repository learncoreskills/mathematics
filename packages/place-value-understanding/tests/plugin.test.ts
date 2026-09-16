import { describe, expect, it } from "vitest";

import {
  createMasterySignal,
  createSession,
  placeValueUnderstandingPlugin,
} from "../src/plugin.js";
import { COMPETENCY_ID } from "../src/types.js";

describe("placeValueUnderstandingPlugin.validateAnswer", () => {
  it("returns correct: true for the right option, false for a wrong one", () => {
    const question = placeValueUnderstandingPlugin.generateQuestion(1, 1);
    expect(
      placeValueUnderstandingPlugin.validateAnswer(question, question.correctOptionId),
    ).toEqual({ correct: true });

    const wrongOption = question.options.find((o) => o.id !== question.correctOptionId)!;
    expect(placeValueUnderstandingPlugin.validateAnswer(question, wrongOption.id)).toEqual({
      correct: false,
    });
  });

  it("is total and correct across many generated questions", () => {
    for (const grade of [1, 2, 3, 4, 5] as const) {
      for (let seed = 0; seed < 100; seed++) {
        const question = placeValueUnderstandingPlugin.generateQuestion(grade, seed);
        expect(
          placeValueUnderstandingPlugin.validateAnswer(question, question.correctOptionId),
        ).toEqual({ correct: true });
        expect(
          placeValueUnderstandingPlugin.validateAnswer(question, "not-a-real-option-id"),
        ).toEqual({ correct: false });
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
    const a = createSession(5, 99);
    const b = createSession(5, 99);
    expect(a).toEqual(b);
  });

  it("supports an abandoned session — signals for a partial subset succeed independently", () => {
    const session = createSession(2, 7);
    const answeredSoFar = session.questions.slice(0, 3);
    for (const question of answeredSoFar) {
      const { correct } = placeValueUnderstandingPlugin.validateAnswer(
        question,
        question.correctOptionId,
      );
      const signal = createMasterySignal(question, correct, 1000, Date.now());
      expect(signal.questionId).toBe(question.id);
      expect(signal.correct).toBe(true);
    }
  });
});

describe("createMasterySignal", () => {
  it("produces exactly the shared MasterySignal shape", () => {
    const question = placeValueUnderstandingPlugin.generateQuestion(1, 1);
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
    const question = placeValueUnderstandingPlugin.generateQuestion(1, 1);
    const signal = createMasterySignal(question, true, 1500, 1_700_000_000_000);
    expect(signal).not.toHaveProperty("endReason");
  });

  it("includes endReason when provided", () => {
    const question = placeValueUnderstandingPlugin.generateQuestion(1, 1);
    const signal = createMasterySignal(question, false, 1500, 1_700_000_000_000, "timeout");
    expect(signal.endReason).toBe("timeout");
  });
});
