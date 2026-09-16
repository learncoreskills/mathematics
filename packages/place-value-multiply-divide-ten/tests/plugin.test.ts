import { validatePluginRegistry } from "@learncoreskills/plugin-engine";
import { describe, expect, it } from "vitest";

import {
  COMPETENCY_ID,
  createMasterySignal,
  createSession,
  placeValueMultiplyDivideTenPlugin,
} from "../src/plugin.js";

describe("placeValueMultiplyDivideTenPlugin.validateAnswer (rule 4)", () => {
  it("returns correct: true for the right answer", () => {
    const question = placeValueMultiplyDivideTenPlugin.generateQuestion(1, 1);
    expect(placeValueMultiplyDivideTenPlugin.validateAnswer(question, question.correctAnswer)).toEqual({
      correct: true,
    });
  });

  it("returns correct: false for a wrong answer, with the correct answer still readable to reveal", () => {
    const question = placeValueMultiplyDivideTenPlugin.generateQuestion(1, 1);
    expect(
      placeValueMultiplyDivideTenPlugin.validateAnswer(question, question.correctAnswer + 1),
    ).toEqual({ correct: false });
    expect(question.correctAnswer).toBeTypeOf("number");
  });

  it("is total and correct across many grades/seeds/answers", () => {
    for (const grade of [1, 2, 3, 4, 5] as const) {
      for (let seed = 0; seed < 200; seed++) {
        const question = placeValueMultiplyDivideTenPlugin.generateQuestion(grade, seed);
        expect(placeValueMultiplyDivideTenPlugin.validateAnswer(question, question.correctAnswer)).toEqual({
          correct: true,
        });
        expect(
          placeValueMultiplyDivideTenPlugin.validateAnswer(question, question.correctAnswer - 1),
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
    const a = createSession(4, 99);
    const b = createSession(4, 99);
    expect(a).toEqual(b);
  });

  it("supports an abandoned session — signals for a partial subset succeed independently", () => {
    const session = createSession(2, 7);
    const answeredSoFar = session.questions.slice(0, 3);
    for (const question of answeredSoFar) {
      const { correct } = placeValueMultiplyDivideTenPlugin.validateAnswer(question, question.correctAnswer);
      const signal = createMasterySignal(question, correct, 1000, Date.now());
      expect(signal.questionId).toBe(question.id);
      expect(signal.correct).toBe(true);
    }
  });
});

describe("createMasterySignal", () => {
  it("produces exactly the FR-008 shape", () => {
    const question = placeValueMultiplyDivideTenPlugin.generateQuestion(1, 1);
    const timestamp = 1_700_000_000_000;
    const signal = createMasterySignal(question, true, 1500, timestamp);

    expect(signal).toEqual({
      competencyId: "math.place-value.multiply-divide-ten",
      grade: question.grade,
      correct: true,
      timeMs: 1500,
      timestamp,
      questionId: question.id,
    });
  });

  it("omits endReason when not provided", () => {
    const question = placeValueMultiplyDivideTenPlugin.generateQuestion(1, 1);
    const signal = createMasterySignal(question, true, 1500, 1_700_000_000_000);
    expect(signal).not.toHaveProperty("endReason");
  });

  it("includes endReason when provided", () => {
    const question = placeValueMultiplyDivideTenPlugin.generateQuestion(1, 1);
    const signal = createMasterySignal(question, false, 1500, 1_700_000_000_000, "timeout");
    expect(signal.endReason).toBe("timeout");
  });
});

describe("FR-010 — conforms to the plugin-engine contract without redefining it", () => {
  it("validates successfully against validatePluginRegistry", () => {
    const competencies = [
      {
        id: COMPETENCY_ID,
        nameKey: "competency.math.place-value.multiply-divide-ten.name",
        descriptionKey: "competency.math.place-value.multiply-divide-ten.description",
        subjectId: "mathematics",
        targetGrade: 1 as const,
        gradeCount: 5,
        prerequisiteIds: [],
      },
    ];
    const result = validatePluginRegistry([placeValueMultiplyDivideTenPlugin], competencies);
    expect(result.valid).toBe(true);
    expect(result.errors).toEqual([]);
  });
});
