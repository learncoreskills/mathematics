import { validatePluginRegistry } from "@learncoreskills/plugin-engine";
import { describe, expect, it } from "vitest";

import { createMasterySignal, createSession, numberSenseCountingRangePlugin } from "../src/plugin.js";
import { COMPETENCY_ID } from "../src/types.js";

describe("numberSenseCountingRangePlugin.validateAnswer", () => {
  it("validates next/previous questions against the numeric answer", () => {
    for (let seed = 0; seed < 100; seed++) {
      const question = numberSenseCountingRangePlugin.generateQuestion(1, seed);
      if (question.kind === "next" || question.kind === "previous") {
        expect(
          numberSenseCountingRangePlugin.validateAnswer(question, question.numericAnswer!),
        ).toEqual({ correct: true });
        expect(
          numberSenseCountingRangePlugin.validateAnswer(question, question.numericAnswer! + 1000),
        ).toEqual({ correct: false });
      }
    }
  });

  it("validates compare questions against the correct option id", () => {
    for (let seed = 0; seed < 100; seed++) {
      const question = numberSenseCountingRangePlugin.generateQuestion(1, seed);
      if (question.kind === "compare") {
        expect(
          numberSenseCountingRangePlugin.validateAnswer(question, question.correctOptionId!),
        ).toEqual({ correct: true });
        const wrongOptionId = question.correctOptionId === "a" ? "b" : "a";
        expect(
          numberSenseCountingRangePlugin.validateAnswer(question, wrongOptionId),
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
});

describe("createMasterySignal", () => {
  it("produces exactly the FR-008 shape", () => {
    const question = numberSenseCountingRangePlugin.generateQuestion(1, 1);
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
    const question = numberSenseCountingRangePlugin.generateQuestion(1, 1);
    const signal = createMasterySignal(question, true, 1500, 1_700_000_000_000);
    expect(signal).not.toHaveProperty("endReason");
  });

  it("includes endReason when provided", () => {
    const question = numberSenseCountingRangePlugin.generateQuestion(1, 1);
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
        gradeCount: 4,
        prerequisiteIds: [],
      },
    ];
    const result = validatePluginRegistry([numberSenseCountingRangePlugin], competencies);
    expect(result.valid).toBe(true);
    expect(result.errors).toEqual([]);
  });
});
