import { validatePluginRegistry } from "@learncoreskills/plugin-engine";
import { describe, expect, it } from "vitest";

import {
  createMasterySignal,
  createSession,
  numberSensePrimesFactorsPlugin,
} from "../src/plugin.js";
import { COMPETENCY_ID } from "../src/types.js";

describe("numberSensePrimesFactorsPlugin.validateAnswer", () => {
  it("validates is-prime questions against the correct option id", () => {
    for (let seed = 0; seed < 200; seed++) {
      const question = numberSensePrimesFactorsPlugin.generateQuestion(1, seed);
      if (question.kind !== "is-prime") continue;
      expect(
        numberSensePrimesFactorsPlugin.validateAnswer(question, question.correctOptionId!),
      ).toEqual({ correct: true });
      const wrongOptionId = question.correctOptionId === "yes" ? "no" : "yes";
      expect(numberSensePrimesFactorsPlugin.validateAnswer(question, wrongOptionId)).toEqual({
        correct: false,
      });
    }
  });

  it("validates is-factor questions against the correct option id", () => {
    for (let seed = 0; seed < 200; seed++) {
      const question = numberSensePrimesFactorsPlugin.generateQuestion(3, seed);
      if (question.kind !== "is-factor") continue;
      expect(
        numberSensePrimesFactorsPlugin.validateAnswer(question, question.correctOptionId!),
      ).toEqual({ correct: true });
      const wrongOptionId = question.correctOptionId === "yes" ? "no" : "yes";
      expect(numberSensePrimesFactorsPlugin.validateAnswer(question, wrongOptionId)).toEqual({
        correct: false,
      });
    }
  });

  it("validates common-multiple questions against the numeric answer", () => {
    for (let seed = 0; seed < 500; seed++) {
      const question = numberSensePrimesFactorsPlugin.generateQuestion(5, seed);
      if (question.kind !== "common-multiple") continue;
      expect(
        numberSensePrimesFactorsPlugin.validateAnswer(question, question.numericAnswer!),
      ).toEqual({ correct: true });
      expect(
        numberSensePrimesFactorsPlugin.validateAnswer(question, question.numericAnswer! + 1000),
      ).toEqual({ correct: false });
    }
  });

  it("is total: never throws for any (question, answer) pair across all kinds", () => {
    for (let seed = 0; seed < 100; seed++) {
      for (const grade of [1, 2, 3, 4, 5]) {
        const question = numberSensePrimesFactorsPlugin.generateQuestion(grade, seed);
        expect(() => numberSensePrimesFactorsPlugin.validateAnswer(question, "garbage")).not.toThrow();
        expect(() => numberSensePrimesFactorsPlugin.validateAnswer(question, -1)).not.toThrow();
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
});

describe("createMasterySignal", () => {
  it("produces exactly the FR-008 shape", () => {
    const question = numberSensePrimesFactorsPlugin.generateQuestion(1, 1);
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
    const question = numberSensePrimesFactorsPlugin.generateQuestion(1, 1);
    const signal = createMasterySignal(question, true, 1500, 1_700_000_000_000);
    expect(signal).not.toHaveProperty("endReason");
  });

  it("includes endReason when provided", () => {
    const question = numberSensePrimesFactorsPlugin.generateQuestion(1, 1);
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
    const result = validatePluginRegistry([numberSensePrimesFactorsPlugin], competencies);
    expect(result.valid).toBe(true);
    expect(result.errors).toEqual([]);
  });
});
